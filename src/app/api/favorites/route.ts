
import { NextRequest, NextResponse, connection } from "next/server";

import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

// GET: Fetch logged-in user's favorite listings
export async function GET() {
  try {
    await connection();

    const session = await verifySession();

    if (!session) {
      return NextResponse.json(
        { message: "Please login first." },
        { status: 401 }
      );
    }

    const favorites = await prisma.favorite.findMany({
      where: {
        userId: session.userId,
      },
      include: {
        listing: {
          include: {
            owner: {
              select: {
                name: true,
                phone: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ favorites });
  } catch (error) {
    console.error("Fetch favorites error:", error);

    return NextResponse.json(
      { message: "Unable to fetch favorites." },
      { status: 500 }
    );
  }
}

// POST: Add listing to favorites
export async function POST(request: NextRequest) {
  try {
    const session = await verifySession();

    if (!session) {
      return NextResponse.json(
        { message: "Please login first." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);

    const listingId =
      typeof body?.listingId === "string"
        ? body.listingId.trim()
        : "";

    if (!listingId) {
      return NextResponse.json(
        { message: "Listing ID is required." },
        { status: 400 }
      );
    }

    const listing = await prisma.listing.findFirst({
      where: {
        id: listingId,
        status: "APPROVED",
      },
      select: {
        id: true,
      },
    });

    if (!listing) {
      return NextResponse.json(
        { message: "Listing not found." },
        { status: 404 }
      );
    }

    const favorite = await prisma.favorite.upsert({
      where: {
        userId_listingId: {
          userId: session.userId,
          listingId,
        },
      },
      update: {},
      create: {
        userId: session.userId,
        listingId,
      },
    });

    return NextResponse.json(
      {
        message: "Added to favorites successfully.",
        favorite,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Add favorite error:", error);

    return NextResponse.json(
      { message: "Unable to add favorite." },
      { status: 500 }
    );
  }
}

// DELETE: Remove listing from favorites
export async function DELETE(request: NextRequest) {
  try {
    const session = await verifySession();

    if (!session) {
      return NextResponse.json(
        { message: "Please login first." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);

    const listingId =
      typeof body?.listingId === "string"
        ? body.listingId.trim()
        : "";

    if (!listingId) {
      return NextResponse.json(
        { message: "Listing ID is required." },
        { status: 400 }
      );
    }

    const result = await prisma.favorite.deleteMany({
      where: {
        userId: session.userId,
        listingId,
      },
    });

    return NextResponse.json({
      message: result.count
        ? "Removed from favorites successfully."
        : "Listing was not in favorites.",
    });
  } catch (error) {
    console.error("Remove favorite error:", error);

    return NextResponse.json(
      { message: "Unable to remove favorite." },
      { status: 500 }
    );
  }
}
