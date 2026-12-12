
import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

const listingSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().min(10).max(3000),

    category: z.enum([
      "COLLEGE",
      "HOSTEL",
      "ROOM",
      "FOOD",
      "TUITION",
      "JOB",
    ]),

    price: z.number().positive().optional().nullable(),

    address: z.string().trim().min(3).max(200),
    city: z.string().trim().min(2).max(100),

    image: z.string().url().optional().nullable(),
    images: z.array(z.string().url()).max(10).optional(),

    phone: z.string().trim().max(20).optional().nullable(),

    // Hostel details
    hostelGender: z
      .enum(["BOYS", "GIRLS", "UNISEX"])
      .optional()
      .nullable(),

    // Room details
    roomType: z
      .enum(["SINGLE", "SHARING", "FLAT", "PG"])
      .optional()
      .nullable(),

    deposit: z.number().nonnegative().optional().nullable(),

    foodAvailable: z.boolean().optional().default(false),
    wifiAvailable: z.boolean().optional().default(false),
    attachedBathroom: z.boolean().optional().default(false),
    laundryAvailable: z.boolean().optional().default(false),

    availableBeds: z.number().int().positive().optional().nullable(),

    // Food Finder details
    foodType: z
      .enum(["RESTAURANT", "CAFE", "MESS", "FAST_FOOD"])
      .optional()
      .nullable(),

    openingTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .optional()
      .nullable(),

    closingTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .optional()
      .nullable(),

    deliveryAvailable: z.boolean().optional().default(false),

    // GPS location
    latitude: z.number().min(-90).max(90).optional().nullable(),
    longitude: z.number().min(-180).max(180).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    // Hostel validation
    if (data.category === "HOSTEL" && !data.hostelGender) {
      ctx.addIssue({
        code: "custom",
        path: ["hostelGender"],
        message: "Please select the hostel gender type.",
      });
    }

    // Room validation
    if (data.category === "ROOM" && !data.roomType) {
      ctx.addIssue({
        code: "custom",
        path: ["roomType"],
        message: "Please select the room type.",
      });
    }

    if (data.category !== "HOSTEL" && data.hostelGender) {
      ctx.addIssue({
        code: "custom",
        path: ["hostelGender"],
        message: "Hostel gender is only valid for hostel listings.",
      });
    }

    if (data.category !== "ROOM" && data.roomType) {
      ctx.addIssue({
        code: "custom",
        path: ["roomType"],
        message: "Room type is only valid for room listings.",
      });
    }

    // Accommodation validation
    const isAccommodation =
      data.category === "HOSTEL" || data.category === "ROOM";

    if (
      !isAccommodation &&
      (data.deposit != null ||
        data.availableBeds != null ||
        data.foodAvailable ||
        data.wifiAvailable ||
        data.attachedBathroom ||
        data.laundryAvailable)
    ) {
      ctx.addIssue({
        code: "custom",
        message:
          "Accommodation details are only valid for hostel or room listings.",
      });
    }

    // Food Finder validation
    if (data.category === "FOOD") {
      if (!data.foodType) {
        ctx.addIssue({
          code: "custom",
          path: ["foodType"],
          message: "Please select a food business type.",
        });
      }

      if (!data.openingTime) {
        ctx.addIssue({
          code: "custom",
          path: ["openingTime"],
          message: "Please provide the opening time.",
        });
      }

      if (!data.closingTime) {
        ctx.addIssue({
          code: "custom",
          path: ["closingTime"],
          message: "Please provide the closing time.",
        });
      }
    } else if (
      data.foodType != null ||
      data.openingTime != null ||
      data.closingTime != null ||
      data.deliveryAvailable
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Food details are only valid for food listings.",
      });
    }

    // GPS validation
    if (
      (data.latitude == null) !== (data.longitude == null)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["latitude"],
        message: "Latitude and longitude must be provided together.",
      });
    }
  });

export async function POST(request: Request) {
  try {
    const session = await verifySession();

    if (!session) {
      return NextResponse.json(
        { message: "Please login to create a listing." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const result = listingSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          message: "Please provide valid listing details.",
          errors: result.error.flatten(),
        },
        { status: 400 }
      );
    }

    const data = result.data;

    const imageUrls =
      data.images && data.images.length > 0
        ? data.images
        : data.image
          ? [data.image]
          : [];

    const isAccommodation =
      data.category === "HOSTEL" || data.category === "ROOM";

    const isFood = data.category === "FOOD";

    const listing = await prisma.listing.create({
      data: {
        title: data.title,
        description: data.description,
        category: data.category,
        price: data.price ?? null,
        address: data.address,
        city: data.city,

        image: imageUrls[0] ?? null,
        images: imageUrls,

        phone: data.phone || null,
        ownerId: session.userId,

        // Hostel and Room
        hostelGender:
          data.category === "HOSTEL"
            ? data.hostelGender ?? null
            : null,

        roomType:
          data.category === "ROOM"
            ? data.roomType ?? null
            : null,

        deposit: isAccommodation
          ? data.deposit ?? null
          : null,

        foodAvailable: isAccommodation
          ? data.foodAvailable
          : false,

        wifiAvailable: isAccommodation
          ? data.wifiAvailable
          : false,

        attachedBathroom: isAccommodation
          ? data.attachedBathroom
          : false,

        laundryAvailable: isAccommodation
          ? data.laundryAvailable
          : false,

        availableBeds: isAccommodation
          ? data.availableBeds ?? null
          : null,

        // Food Finder
        foodType: isFood
          ? data.foodType ?? null
          : null,

        openingTime: isFood
          ? data.openingTime ?? null
          : null,

        closingTime: isFood
          ? data.closingTime ?? null
          : null,

        deliveryAvailable: isFood
          ? data.deliveryAvailable
          : false,

        // GPS
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
      },
    });

    return NextResponse.json(
      {
        message:
          "Listing submitted successfully. It is waiting for admin approval.",
        listing,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create listing error:", error);

    return NextResponse.json(
      { message: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const listings = await prisma.listing.findMany({
      where: {
        status: "APPROVED",
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const formattedListings = listings.map((listing) => ({
      ...listing,
      images:
        listing.images.length > 0
          ? listing.images
          : listing.image
            ? [listing.image]
            : [],
    }));

    return NextResponse.json({ listings: formattedListings });
  } catch (error) {
    console.error("Fetch listings error:", error);

    return NextResponse.json(
      { message: "Unable to fetch listings." },
      { status: 500 }
    );
  }
}
