import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authz";
import {
  createNotification,
  enqueueNotificationEmail,
} from "@/lib/notifications";
import { adminVerificationSchema } from "@/lib/phase5-validation";
import { createAdminAuditLog } from "@/lib/admin-audit";

export async function GET(request?: NextRequest) {
  const session = await requireAdmin();

  if (!session) {
    return NextResponse.json(
      { message: "Unauthorized. Admin access required." },
      { status: 403 }
    );
  }

  try {
    const includeHistory =
      Boolean(request) &&
      request!.nextUrl.searchParams.get("includeHistory") === "true";

    const requests =
      await prisma.listingVerificationRequest.findMany({
        where: {
          status: "PENDING",
        },
        include: {
          listing: {
            select: {
              id: true,
              title: true,
              status: true,
              verificationStatus: true,
            },
          },
          requester: {
            select: {
              name: true,
              email: true,
              phone: true,
            },
          },
          reviewedBy: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: "asc",
        },
      });

    if (!includeHistory) {
      return NextResponse.json({ requests });
    }

    const history =
      await prisma.listingVerificationRequest.findMany({
        where: {
          status: {
            in: ["APPROVED", "REJECTED"],
          },
        },
        include: {
          listing: {
            select: {
              id: true,
              title: true,
              status: true,
              verificationStatus: true,
            },
          },
          requester: {
            select: {
              name: true,
              email: true,
              phone: true,
            },
          },
          reviewedBy: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          reviewedAt: "desc",
        },
      });

    return NextResponse.json({ requests, history });
  } catch (error) {
    console.error("Admin fetch verification requests error:", error);

    return NextResponse.json(
      { message: "Unable to fetch verification requests." },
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
    const result = adminVerificationSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Invalid verification decision." },
        { status: 400 }
      );
    }

    const verificationRequest =
      await prisma.listingVerificationRequest.findUnique({
        where: { id: result.data.requestId },
        include: {
          listing: {
            select: {
              id: true,
              title: true,
            },
          },
          requester: {
            select: {
              email: true,
            },
          },
        },
      });

    if (
      !verificationRequest ||
      verificationRequest.status !== "PENDING"
    ) {
      return NextResponse.json(
        { message: "Pending verification request not found." },
        { status: 404 }
      );
    }

    const approved =
      result.data.status === "APPROVED";

    const updated =
      await prisma.$transaction(async (tx) => {
        const change =
          await tx.listingVerificationRequest.updateMany({
            where: {
              id: verificationRequest.id,
              status: "PENDING",
            },
            data: {
              status: result.data.status,
              reviewNote:
                result.data.reviewNote || null,
              reviewedById: session.userId,
              reviewedAt: new Date(),
            },
          });

        if (change.count !== 1) {
          return { kind: "CONFLICT" as const };
        }

        await tx.listing.update({
          where: { id: verificationRequest.listingId },
          data: {
            verificationStatus: approved
              ? "VERIFIED"
              : "REJECTED",
            verifiedAt: approved ? new Date() : null,
            verifiedById: approved
              ? session.userId
              : null,
          },
        });

        await createNotification(tx, {
          userId: verificationRequest.requesterId,
          type: "VERIFICATION_DECISION",
          title: approved
            ? "Listing verification approved"
            : "Listing verification rejected",
          message: approved
            ? `${verificationRequest.listing.title} was verified by an admin.`
            : `${verificationRequest.listing.title} verification was rejected.`,
          link: `/listings/${verificationRequest.listingId}`,
        });

        await createAdminAuditLog(tx, {
          actorId: session.userId,
          action: approved
            ? "VERIFICATION_APPROVED"
            : "VERIFICATION_REJECTED",
          targetType: "LISTING_VERIFICATION_REQUEST",
          targetId: verificationRequest.id,
          metadata: {
            status: approved ? "APPROVED" : "REJECTED",
            listingId: verificationRequest.listingId,
            ...(result.data.reviewNote
              ? { reviewNote: result.data.reviewNote }
              : {}),
          },
        });

        const changed =
          await tx.listingVerificationRequest.findUnique({
            where: { id: verificationRequest.id },
          });

        if (!changed) {
          throw new Error(
            "Verification request disappeared after update."
          );
        }

        return {
          kind: "UPDATED" as const,
          request: changed,
        };
      });

    if (updated.kind === "CONFLICT") {
      return NextResponse.json(
        {
          message:
            "Pending verification request was already processed.",
        },
        { status: 409 }
      );
    }

    await enqueueNotificationEmail({
      userId: verificationRequest.requesterId,
      recipientEmail:
        verificationRequest.requester.email,
      title: approved
        ? "Listing verification approved"
        : "Listing verification rejected",
      message: approved
        ? `${verificationRequest.listing.title} was verified by an admin.`
        : `${verificationRequest.listing.title} verification was rejected.`,
      link: `/listings/${verificationRequest.listingId}`,
    });

    return NextResponse.json({
      message: "Verification request updated.",
      request: updated.request,
    });
  } catch (error) {
    console.error(
      "Admin update verification request error:",
      error
    );

    return NextResponse.json(
      { message: "Unable to update verification request." },
      { status: 503 }
    );
  }
}
