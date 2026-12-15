import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import type {
  ListingCategory,
  ListingStatus,
} from "@/generated/prisma/enums";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/authz";
import {
  createAdminAuditLog,
  createListingStatusHistory,
} from "@/lib/admin-audit";
import {
  adminListingBulkSchema,
  adminListingDecisionSchema,
  parseAdminPagination,
} from "@/lib/phase6-validation";

function formatListing(listing: Record<string, unknown>) {
  const images = listing.images as string[];
  const image = listing.image as string | null;

  return {
    ...listing,
    images:
      images.length > 0 ? images : image ? [image] : [],
    foodDetails:
      listing.category === "FOOD"
        ? {
            foodType: listing.foodType,
            averagePrice: listing.price,
            openingTime: listing.openingTime,
            closingTime: listing.closingTime,
            deliveryAvailable: listing.deliveryAvailable,
          }
        : null,
    accommodationDetails:
      listing.category === "HOSTEL" ||
      listing.category === "ROOM"
        ? {
            hostelGender: listing.hostelGender,
            roomType: listing.roomType,
            deposit: listing.deposit,
            availableBeds: listing.availableBeds,
            foodAvailable: listing.foodAvailable,
            wifiAvailable: listing.wifiAvailable,
            attachedBathroom: listing.attachedBathroom,
            laundryAvailable: listing.laundryAvailable,
          }
        : null,
    categoryDetails:
      listing.category === "COLLEGE"
        ? {
            educationLevel: listing.educationLevel,
            collegeType: listing.collegeType,
            affiliation: listing.affiliation,
            programs: listing.programs,
            facilities: listing.collegeFacilities,
            admissionInfo: listing.admissionInfo,
            eligibility: listing.eligibility,
            contactEmail: listing.contactEmail,
          }
        : listing.category === "HOSTEL"
          ? {
              roomSharingOptions: listing.roomSharingOptions,
              hostelRules: listing.hostelRules,
              hostelFacilities: listing.hostelFacilities,
              availabilityStatus: listing.availabilityStatus,
            }
          : listing.category === "ROOM"
            ? {
                rentalRules: listing.rentalRules,
                availabilityStatus: listing.availabilityStatus,
              }
            : listing.category === "FOOD"
              ? {
                  cuisine: listing.cuisine,
                  menuItems: listing.menuItems,
                  priceRange: listing.priceRange,
                }
              : listing.category === "TUITION"
                ? {
                    subjects: listing.subjects,
                    classLevels: listing.classLevels,
                    qualifications:
                      listing.tutorQualifications,
                    teachingMode: listing.teachingMode,
                    experience: listing.tutorExperience,
                    availability: listing.tutorAvailability,
                  }
                : listing.category === "JOB"
                  ? {
                      companyName: listing.companyName,
                      salaryMin: listing.salaryMin,
                      salaryMax: listing.salaryMax,
                      jobType: listing.jobType,
                      skills: listing.skills,
                      qualifications: listing.qualifications,
                      applicationDeadline:
                        listing.applicationDeadline,
                    }
                  : listing.category === "LOCAL_SERVICE"
                    ? {
                        serviceCategories:
                          listing.serviceCategories,
                        serviceArea: listing.serviceArea,
                        serviceAvailability:
                          listing.serviceAvailability,
                      }
                    : null,
    locationDetails:
      listing.latitude !== null &&
      listing.longitude !== null
        ? {
            latitude: listing.latitude,
            longitude: listing.longitude,
            hasCoordinates: true,
          }
        : {
            latitude: null,
            longitude: null,
            hasCoordinates: false,
          },
  };
}

export async function GET(request?: NextRequest) {
  const session = await requireAdmin();

  if (!session) {
    return NextResponse.json(
      { message: "Unauthorized. Admin access required." },
      { status: 403 }
    );
  }

  try {
    const hasFilters =
      Boolean(request) &&
      request!.nextUrl.searchParams.toString().length > 0;

    if (!hasFilters) {
      const listings = await prisma.listing.findMany({
        where: {
          status: "PENDING",
        },
        include: {
          owner: {
            select: {
              name: true,
              email: true,
              phone: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      return NextResponse.json({
        listings: listings.map(formatListing),
        total: listings.length,
      });
    }

    const status = request!.nextUrl.searchParams.get("status");
    const category = request!.nextUrl.searchParams.get("category");
    const search = request!.nextUrl.searchParams
      .get("search")
      ?.trim();
    const pagination = parseAdminPagination(
      request!.nextUrl.searchParams
    );

    if (!pagination) {
      return NextResponse.json(
        { message: "Invalid pagination parameters." },
        { status: 400 }
      );
    }

    const { page, limit } = pagination;

    const validStatus: ListingStatus | undefined =
      status === "PENDING" ||
      status === "APPROVED" ||
      status === "REJECTED"
        ? status
        : undefined;
    const validCategory: ListingCategory | undefined =
      category &&
      [
        "COLLEGE",
        "HOSTEL",
        "ROOM",
        "FOOD",
        "TUITION",
        "JOB",
        "LOCAL_SERVICE",
      ].includes(category)
        ? (category as ListingCategory)
        : undefined;

    const where: Prisma.ListingWhereInput = {
      ...(validStatus ? { status: validStatus } : {}),
      ...(validCategory ? { category: validCategory } : {}),
      ...(search
        ? {
            OR: [
              {
                title: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                address: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                city: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
              {
                owner: {
                  name: {
                    contains: search,
                    mode: "insensitive" as const,
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [listings, total] = await prisma.$transaction(async (tx) => {
      const result = await tx.listing.findMany({
        where,
        include: {
          owner: {
            select: {
              name: true,
              email: true,
              phone: true,
            },
          },
          statusHistory: {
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
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip: (page - 1) * limit,
        take: limit,
      });

      const count = await tx.listing.count({ where });

      return [result, count] as const;
    });

    return NextResponse.json({
      listings: listings.map(formatListing),
      total,
      page,
      limit,
    });
  } catch (error) {
    console.error("Admin fetch listings error:", error);

    return NextResponse.json(
      { message: "Unable to fetch listings." },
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
    const result = adminListingDecisionSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Invalid listing decision." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(
      async (tx) => {
        const listing = await tx.listing.findUnique({
          where: { id: result.data.listingId },
          select: {
            id: true,
            status: true,
          },
        });

        if (!listing) {
          return { kind: "NOT_FOUND" as const };
        }

        if (listing.status !== "PENDING") {
          return { kind: "NOT_PENDING" as const };
        }

        const change = await tx.listing.updateMany({
          where: {
            id: listing.id,
            status: "PENDING",
          },
          data: {
            status: result.data.status,
            rejectionReason:
              result.data.status === "REJECTED"
                ? result.data.rejectionReason
                : null,
          },
        });

        if (change.count !== 1) {
          return { kind: "CONFLICT" as const };
        }

        await createListingStatusHistory(tx, {
          listingId: listing.id,
          actorId: session.userId,
          fromStatus: listing.status,
          toStatus: result.data.status,
          rejectionReason:
            result.data.status === "REJECTED"
              ? result.data.rejectionReason
              : null,
        });

        await createAdminAuditLog(tx, {
          actorId: session.userId,
          action:
            result.data.status === "APPROVED"
              ? "LISTING_APPROVED"
              : "LISTING_REJECTED",
          targetType: "LISTING",
          targetId: listing.id,
          metadata: {
            previousStatus: listing.status,
            nextStatus: result.data.status,
            ...(result.data.rejectionReason
              ? { rejectionReason: result.data.rejectionReason }
              : {}),
          },
        });

        return {
          kind: "UPDATED" as const,
          listingId: listing.id,
        };
      },
      { isolationLevel: "Serializable" }
    );

    if (updated.kind === "NOT_FOUND") {
      return NextResponse.json(
        { message: "Listing not found." },
        { status: 404 }
      );
    }

    if (updated.kind === "NOT_PENDING") {
      return NextResponse.json(
        { message: "Listing is no longer pending." },
        { status: 409 }
      );
    }

    if (updated.kind === "CONFLICT") {
      return NextResponse.json(
        { message: "Listing status changed concurrently." },
        { status: 409 }
      );
    }

    const listing = await prisma.listing.findUnique({
      where: { id: updated.listingId },
      include: {
        owner: {
          select: {
            name: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    return NextResponse.json({
      message: `Listing ${result.data.status.toLowerCase()} successfully.`,
      listing,
    });
  } catch (error) {
    console.error("Admin update listing error:", error);

    return NextResponse.json(
      { message: "Unable to update listing." },
      { status: 503 }
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await requireAdmin();

  if (!session) {
    return NextResponse.json(
      { message: "Unauthorized. Admin access required." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const result = adminListingBulkSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Invalid bulk listing decision." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(
      async (tx) => {
        const pendingListings = await tx.listing.findMany({
          where: {
            id: { in: result.data.listingIds },
            status: "PENDING",
          },
          select: {
            id: true,
            status: true,
          },
        });

        let processed = 0;

        for (const listing of pendingListings) {
          const change = await tx.listing.updateMany({
            where: {
              id: listing.id,
              status: "PENDING",
            },
            data: {
              status: result.data.status,
              rejectionReason:
                result.data.status === "REJECTED"
                  ? result.data.rejectionReason
                  : null,
            },
          });

          if (change.count !== 1) {
            continue;
          }

          await createListingStatusHistory(tx, {
            listingId: listing.id,
            actorId: session.userId,
            fromStatus: listing.status,
            toStatus: result.data.status,
            rejectionReason:
              result.data.status === "REJECTED"
                ? result.data.rejectionReason
                : null,
          });

          await createAdminAuditLog(tx, {
            actorId: session.userId,
            action:
              result.data.status === "APPROVED"
                ? "LISTING_BULK_APPROVED"
                : "LISTING_BULK_REJECTED",
            targetType: "LISTING",
            targetId: listing.id,
            metadata: {
              previousStatus: listing.status,
              nextStatus: result.data.status,
              bulk: true,
              ...(result.data.rejectionReason
                ? {
                    rejectionReason:
                      result.data.rejectionReason,
                  }
                : {}),
            },
          });

          processed += 1;
        }

        return {
          processed,
          skipped:
            result.data.listingIds.length - processed,
        };
      },
      { isolationLevel: "Serializable" }
    );

    if (updated.processed === 0) {
      return NextResponse.json(
        { message: "No pending listings were found." },
        { status: 409 }
      );
    }

    return NextResponse.json({
      message: `${updated.processed} listing${updated.processed === 1 ? "" : "s"} updated.`,
      processed: updated.processed,
      skipped: updated.skipped,
    });
  } catch (error) {
    console.error("Admin bulk update listings error:", error);

    return NextResponse.json(
      { message: "Unable to update listings." },
      { status: 503 }
    );
  }
}
