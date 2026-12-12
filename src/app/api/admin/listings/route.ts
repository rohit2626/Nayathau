
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

async function checkAdmin() {
  const session = await verifySession();

  if (!session) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: {
      id: session.userId,
    },
    select: {
      role: true,
    },
  });

  if (user?.role !== "ADMIN") {
    return null;
  }

  return session;
}

// GET: Fetch all pending listings, including Food Finder details
export async function GET() {
  try {
    const session = await checkAdmin();

    if (!session) {
      return NextResponse.json(
        { message: "Unauthorized. Admin access required." },
        { status: 403 }
      );
    }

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

    const formattedListings = listings.map((listing) => ({
      ...listing,

      // Images
      images:
        listing.images.length > 0
          ? listing.images
          : listing.image
            ? [listing.image]
            : [],

      // Food Finder details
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

      // Accommodation details
      accommodationDetails:
        listing.category === "HOSTEL" || listing.category === "ROOM"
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

      // GPS details
      locationDetails:
        listing.latitude !== null && listing.longitude !== null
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
    }));

    return NextResponse.json({
      listings: formattedListings,
      total: formattedListings.length,
    });
  } catch (error) {
    console.error("Admin fetch listings error:", error);

    return NextResponse.json(
      { message: "Unable to fetch listings." },
      { status: 500 }
    );
  }
}

// PATCH: Approve or reject a pending listing
export async function PATCH(request: Request) {
  try {
    const session = await checkAdmin();

    if (!session) {
      return NextResponse.json(
        { message: "Unauthorized. Admin access required." },
        { status: 403 }
      );
    }

    let body;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "Invalid JSON request." },
        { status: 400 }
      );
    }

    const { listingId, status } = body ?? {};

    if (
      typeof listingId !== "string" ||
      !listingId.trim() ||
      typeof status !== "string" ||
      !["APPROVED", "REJECTED"].includes(status)
    ) {
      return NextResponse.json(
        { message: "Invalid listing ID or status." },
        { status: 400 }
      );
    }

    const nextStatus = status as "APPROVED" | "REJECTED";

    const result = await prisma.listing.updateMany({
      where: {
        id: listingId,
        status: "PENDING",
      },
      data: {
        status: nextStatus,
      },
    });

    if (result.count === 0) {
      return NextResponse.json(
        {
          message: "Pending listing not found or already processed.",
        },
        { status: 404 }
      );
    }

    const listing = await prisma.listing.findUnique({
      where: {
        id: listingId,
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
    });

    return NextResponse.json({
      message: `Listing ${nextStatus.toLowerCase()} successfully.`,
      listing,
    });
  } catch (error) {
    console.error("Admin update listing error:", error);

    return NextResponse.json(
      { message: "Unable to update listing." },
      { status: 500 }
    );
  }
}
