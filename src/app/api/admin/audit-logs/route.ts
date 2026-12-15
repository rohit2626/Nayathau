import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authz";
import { AdminAction } from "@/generated/prisma/enums";
import { parseAdminPagination } from "@/lib/phase6-validation";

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

    const action = search
      ? Object.values(AdminAction).find(
          (value) =>
            value === search.toUpperCase()
        )
      : undefined;

    const where = search
      ? {
          OR: [
            ...(action ? [{ action }] : []),
            {
              targetType: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              targetId: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
          ],
        }
      : {};

    const [logs, total] = await prisma.$transaction(async (tx) => {
      const result = await tx.adminAuditLog.findMany({
        where,
        include: {
          actor: {
            select: {
              name: true,
              email: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip: (page - 1) * limit,
        take: limit,
      });

      const count = await tx.adminAuditLog.count({ where });

      return [result, count] as const;
    });

    return NextResponse.json({
      logs,
      total,
      page,
      limit,
    });
  } catch (error) {
    console.error("Admin fetch audit logs error:", error);

    return NextResponse.json(
      { message: "Unable to fetch audit logs." },
      { status: 503 }
    );
  }
}
