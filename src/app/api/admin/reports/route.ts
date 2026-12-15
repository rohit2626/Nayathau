import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authz";
import {
  createNotification,
  enqueueNotificationEmail,
} from "@/lib/notifications";
import { adminReportSchema } from "@/lib/phase5-validation";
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

    const reports = await prisma.listingReport.findMany({
      where: {
        status: {
          in: ["OPEN", "REVIEWED"],
        },
      },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            status: true,
          },
        },
        reporter: {
          select: {
            name: true,
            email: true,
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
      return NextResponse.json({ reports });
    }

    const history = await prisma.listingReport.findMany({
      where: {
        status: {
          in: ["RESOLVED", "DISMISSED"],
        },
      },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            status: true,
          },
        },
        reporter: {
          select: {
            name: true,
            email: true,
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

    return NextResponse.json({ reports, history });
  } catch (error) {
    console.error("Admin fetch reports error:", error);

    return NextResponse.json(
      { message: "Unable to fetch reports." },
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
    const result = adminReportSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Invalid report decision." },
        { status: 400 }
      );
    }

    const report = await prisma.listingReport.findUnique({
      where: { id: result.data.reportId },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
          },
        },
        reporter: {
          select: {
            email: true,
          },
        },
      },
    });

    if (!report) {
      return NextResponse.json(
        { message: "Report not found." },
        { status: 404 }
      );
    }

    if (report.status === result.data.status) {
      return NextResponse.json(
        { message: "Report was already processed." },
        { status: 409 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const change = await tx.listingReport.updateMany({
        where: {
          id: report.id,
          status: report.status,
        },
        data: {
          status: result.data.status,
          resolutionNote:
            result.data.resolutionNote || null,
          reviewedById: session.userId,
          reviewedAt: new Date(),
        },
      });

      if (change.count !== 1) {
        return { kind: "CONFLICT" as const };
      }

      await createNotification(tx, {
        userId: report.reporterId,
        type: "REPORT_OUTCOME",
        title: "Listing report updated",
        message: `Your report for ${report.listing.title} was marked ${result.data.status.toLowerCase()}.`,
        link: `/listings/${report.listingId}`,
      });

      await createAdminAuditLog(tx, {
        actorId: session.userId,
        action:
          result.data.status === "REVIEWED"
            ? "REPORT_REVIEWED"
            : result.data.status === "RESOLVED"
              ? "REPORT_RESOLVED"
              : "REPORT_DISMISSED",
        targetType: "LISTING_REPORT",
        targetId: report.id,
        metadata: {
          status: result.data.status,
          ...(result.data.resolutionNote
            ? {
                resolutionNote:
                  result.data.resolutionNote,
              }
            : {}),
        },
      });

      const changed = await tx.listingReport.findUnique({
        where: { id: report.id },
      });

      if (!changed) {
        throw new Error("Report disappeared after update.");
      }

      return {
        kind: "UPDATED" as const,
        report: changed,
      };
    });

    if (updated.kind === "CONFLICT") {
      return NextResponse.json(
        { message: "Report was already processed." },
        { status: 409 }
      );
    }

    await enqueueNotificationEmail({
      userId: report.reporterId,
      recipientEmail: report.reporter.email,
      title: "Listing report updated",
      message: `Your report for ${report.listing.title} was marked ${result.data.status.toLowerCase()}.`,
      link: `/listings/${report.listingId}`,
    });

    return NextResponse.json({
      message: "Report updated.",
      report: updated.report,
    });
  } catch (error) {
    console.error("Admin update report error:", error);

    return NextResponse.json(
      { message: "Unable to update report." },
      { status: 503 }
    );
  }
}
