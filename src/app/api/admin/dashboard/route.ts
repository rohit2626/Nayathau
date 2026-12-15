import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authz";

export async function GET() {
  const session = await requireAdmin();

  if (!session) {
    return NextResponse.json(
      { message: "Unauthorized. Admin access required." },
      { status: 403 }
    );
  }

  try {
    const data = await prisma.$transaction(async (tx) => {
      const [
        totalUsers,
        totalListings,
        pendingListings,
        approvedListings,
        rejectedListings,
        totalEnquiries,
        openReports,
        pendingVerifications,
        recentActivity,
      ] = await Promise.all([
        tx.user.count(),
        tx.listing.count(),
        tx.listing.count({ where: { status: "PENDING" } }),
        tx.listing.count({ where: { status: "APPROVED" } }),
        tx.listing.count({ where: { status: "REJECTED" } }),
        tx.enquiry.count(),
        tx.listingReport.count({
          where: {
            status: {
              in: ["OPEN", "REVIEWED"],
            },
          },
        }),
        tx.listingVerificationRequest.count({
          where: { status: "PENDING" },
        }),
        tx.adminAuditLog.findMany({
          take: 10,
          orderBy: {
            createdAt: "desc",
          },
          include: {
            actor: {
              select: {
                name: true,
                email: true,
              },
            },
          },
        }),
      ]);

      return {
        totalUsers,
        totalListings,
        pendingListings,
        approvedListings,
        rejectedListings,
        totalEnquiries,
        openReports,
        pendingVerifications,
        recentActivity,
      };
    });

    return NextResponse.json(data);
  } catch (error) {
    console.error("Admin dashboard error:", error);

    return NextResponse.json(
      { message: "Unable to fetch dashboard data." },
      { status: 503 }
    );
  }
}
