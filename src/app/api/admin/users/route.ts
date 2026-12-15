import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import type {
  UserRole,
  UserStatus,
} from "@/generated/prisma/enums";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authz";
import { createAdminAuditLog } from "@/lib/admin-audit";
import {
  adminUserActionSchema,
  parseAdminPagination,
} from "@/lib/phase6-validation";

export async function GET(request: NextRequest) {
  const session = await requireAdmin();

  if (!session) {
    return NextResponse.json(
      { message: "Unauthorized. Admin access required." },
      { status: 403 }
    );
  }

  try {
    const search = request.nextUrl.searchParams.get("search")?.trim();
    const status = request.nextUrl.searchParams.get("status");
    const role = request.nextUrl.searchParams.get("role");
    const pagination = parseAdminPagination(
      request.nextUrl.searchParams
    );

    if (!pagination) {
      return NextResponse.json(
        { message: "Invalid pagination parameters." },
        { status: 400 }
      );
    }

    const { page, limit } = pagination;

    const validStatus: UserStatus | undefined =
      status === "ACTIVE" ||
      status === "SUSPENDED" ||
      status === "DELETION_PENDING"
        ? status
        : undefined;
    const validRole: UserRole | undefined =
      role === "USER" || role === "ADMIN" ? role : undefined;

    const where: Prisma.UserWhereInput = {
      ...(validStatus ? { status: validStatus } : {}),
      ...(validRole ? { role: validRole } : {}),
      ...(search
        ? {
            OR: [
              {
                name: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                email: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                phone: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),
    };

    const [users, total] = await prisma.$transaction(async (tx) => {
      const usersResult = await tx.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              listings: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip: (page - 1) * limit,
        take: limit,
      });

      const totalResult = await tx.user.count({ where });

      return [usersResult, totalResult] as const;
    });

    return NextResponse.json({
      users,
      total,
      page,
      limit,
      currentUserId: session.userId,
    });
  } catch (error) {
    console.error("Admin fetch users error:", error);

    return NextResponse.json(
      { message: "Unable to fetch users." },
      { status: 503 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const session = await requireAdmin();

  if (!session) {
    return NextResponse.json(
      { message: "Unauthorized. Admin access required." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const result = adminUserActionSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Invalid user action." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(
      async (tx) => {
        const target = await tx.user.findUnique({
          where: { id: result.data.userId },
          select: {
            id: true,
            role: true,
            status: true,
          },
        });

        if (!target) {
          return { kind: "NOT_FOUND" as const };
        }

        if (
          result.data.action === "SUSPEND" &&
          target.id === session.userId
        ) {
          return { kind: "SELF_SUSPEND" as const };
        }

        const suspending =
          result.data.action === "SUSPEND";

        if (suspending && target.status !== "ACTIVE") {
          return { kind: "ALREADY_SUSPENDED" as const };
        }

        if (!suspending && target.status !== "SUSPENDED") {
          return { kind: "NOT_SUSPENDED" as const };
        }

        if (
          suspending &&
          target.role === "ADMIN" &&
          target.status === "ACTIVE"
        ) {
          const activeAdminCount = await tx.user.count({
            where: {
              role: "ADMIN",
              status: "ACTIVE",
            },
          });

          if (activeAdminCount <= 1) {
            return { kind: "LAST_ADMIN" as const };
          }
        }

        const nextStatus = suspending ? "SUSPENDED" : "ACTIVE";

        const user = await tx.user.update({
          where: { id: target.id },
          data: {
            status: nextStatus,
            ...(suspending
              ? { sessionVersion: { increment: 1 } }
              : {}),
          },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            status: true,
          },
        });

        await createAdminAuditLog(tx, {
          actorId: session.userId,
          action: suspending
            ? "USER_SUSPENDED"
            : "USER_REACTIVATED",
          targetType: "USER",
          targetId: target.id,
          metadata: {
            previousStatus: target.status,
            nextStatus,
          },
        });

        return {
          kind: "UPDATED" as const,
          user,
        };
      },
      { isolationLevel: "Serializable" }
    );

    if (updated.kind === "NOT_FOUND") {
      return NextResponse.json(
        { message: "User not found." },
        { status: 404 }
      );
    }

    if (updated.kind === "SELF_SUSPEND") {
      return NextResponse.json(
        { message: "You cannot suspend your own account." },
        { status: 400 }
      );
    }

    if (updated.kind === "LAST_ADMIN") {
      return NextResponse.json(
        { message: "The last active admin cannot be suspended." },
        { status: 409 }
      );
    }

    if (
      updated.kind === "ALREADY_SUSPENDED" ||
      updated.kind === "NOT_SUSPENDED"
    ) {
      return NextResponse.json(
        { message: "The user is already in that status." },
        { status: 409 }
      );
    }

    return NextResponse.json({
      message:
        result.data.action === "SUSPEND"
          ? "User suspended."
          : "User reactivated.",
      user: updated.user,
    });
  } catch (error) {
    console.error("Admin update user error:", error);

    return NextResponse.json(
      { message: "Unable to update user." },
      { status: 503 }
    );
  }
}
