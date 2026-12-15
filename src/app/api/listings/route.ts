
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";
import { attachListingImages } from "@/lib/listing-images";
import {
  categoryData,
  categoryFieldsShape,
  validateCategoryFields,
} from "@/lib/listing-category-fields";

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
      "LOCAL_SERVICE",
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
  .extend(categoryFieldsShape)
  .superRefine((data, ctx) => {
    // Hostel validation
    if (data.category === "HOSTEL" && !data.hostelGender) {
      ctx.addIssue({
        code: "custom",
        path: ["hostelGender"],
        message: "Please select the hostel gender type.",
      });
    }

    validateCategoryFields(data, ctx);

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

    const listing = await prisma.$transaction(async (tx) => {
      const created = await tx.listing.create({
        data: {
          ...categoryData(data.category, data),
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

      await attachListingImages(
        tx,
        session.userId,
        created.id,
        imageUrls
      );

      return created;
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

const querySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
  search: z.string().trim().max(120).optional(),
  city: z.string().trim().max(100).optional(),
  category: z.enum([
    "COLLEGE",
    "HOSTEL",
    "ROOM",
    "FOOD",
    "TUITION",
    "JOB",
  ]).optional(),
  hostelGender: z.enum(["BOYS", "GIRLS", "UNISEX"]).optional(),
  roomType: z.enum(["SINGLE", "SHARING", "FLAT", "PG"]).optional(),
  foodType: z.enum([
    "RESTAURANT",
    "CAFE",
    "MESS",
    "FAST_FOOD",
  ]).optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  sort: z.enum([
    "newest",
    "oldest",
    "price-low",
    "price-high",
  ]).default("newest"),
  educationLevel: z
    .enum(["SCHOOL", "COLLEGE", "INSTITUTE"])
    .optional(),
  teachingMode: z.enum(["ONLINE", "OFFLINE", "BOTH"]).optional(),
  jobType: z
    .enum(["FULL_TIME", "PART_TIME", "INTERNSHIP", "CONTRACT", "FREELANCE"])
    .optional(),
  priceRange: z.enum(["BUDGET", "MODERATE", "PREMIUM"]).optional(),
  availabilityStatus: z
    .enum(["AVAILABLE", "UNAVAILABLE", "CONTACT_FOR_AVAILABILITY"])
    .optional(),
  serviceCategory: z.string().trim().max(120).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().min(1).max(100).optional(),
});

function haversineKm(
  latitude: number,
  longitude: number,
  targetLatitude: number,
  targetLongitude: number
) {
  const toRadians = (degrees: number) =>
    (degrees * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const deltaLatitude = toRadians(
    targetLatitude - latitude
  );
  const deltaLongitude = toRadians(
    targetLongitude - longitude
  );
  const a =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(toRadians(latitude)) *
      Math.cos(toRadians(targetLatitude)) *
      Math.sin(deltaLongitude / 2) ** 2;

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function GET(request: NextRequest) {
  try {
    const rawQuery = Object.fromEntries(
      request.nextUrl.searchParams.entries()
    );
    const result = querySchema.safeParse(rawQuery);

    if (!result.success) {
      return NextResponse.json(
        { message: "Invalid listing filters." },
        { status: 400 }
      );
    }

    const query = result.data;
    const skip = (query.page - 1) * query.pageSize;

    const where: Prisma.ListingWhereInput = {
      status: "APPROVED",
    };

    if (query.search) {
      where.OR = [
        {
          title: {
            contains: query.search,
            mode: "insensitive",
          },
        },
        {
          description: {
            contains: query.search,
            mode: "insensitive",
          },
        },
        {
          city: {
            contains: query.search,
            mode: "insensitive",
          },
        },
        {
          address: {
            contains: query.search,
            mode: "insensitive",
          },
        },
      ];
    }

    if (query.city) where.city = query.city;
    if (query.category) where.category = query.category;
    if (query.hostelGender) {
      where.hostelGender = query.hostelGender;
    }
    if (query.roomType) where.roomType = query.roomType;
    if (query.foodType) where.foodType = query.foodType;
    if (query.educationLevel) {
      where.educationLevel = query.educationLevel;
    }
    if (query.teachingMode) {
      where.teachingMode = query.teachingMode;
    }
    if (query.jobType) where.jobType = query.jobType;
    if (query.priceRange) where.priceRange = query.priceRange;
    if (query.availabilityStatus) {
      where.availabilityStatus = query.availabilityStatus;
    }
    if (query.serviceCategory) {
      where.serviceCategories = {
        has: query.serviceCategory,
      };
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.price = {};

      if (query.minPrice !== undefined) {
        where.price.gte = query.minPrice;
      }

      if (query.maxPrice !== undefined) {
        where.price.lte = query.maxPrice;
      }
    }

    if (
      query.latitude !== undefined &&
      query.longitude !== undefined &&
      query.radiusKm !== undefined
    ) {
      const latitudeDelta = query.radiusKm / 111;
      const longitudeDelta =
        query.radiusKm /
        (111 * Math.cos((query.latitude * Math.PI) / 180));

      where.latitude = {
        gte: query.latitude - latitudeDelta,
        lte: query.latitude + latitudeDelta,
      };
      where.longitude = {
        gte: query.longitude - longitudeDelta,
        lte: query.longitude + longitudeDelta,
      };
    }

    const orderBy =
      query.sort === "oldest"
        ? { createdAt: "asc" as const }
        : query.sort === "price-low"
          ? { price: "asc" as const }
          : query.sort === "price-high"
            ? { price: "desc" as const }
            : { createdAt: "desc" as const };

    const [listings, total, cityRows, categoryRows] =
      await Promise.all([
        prisma.listing.findMany({
          where,
          orderBy,
          skip,
          take: query.pageSize,
          select: {
            id: true,
            title: true,
            description: true,
            category: true,
            price: true,
            address: true,
            city: true,
            image: true,
            images: true,
            phone: true,
            hostelGender: true,
            roomType: true,
            deposit: true,
            foodAvailable: true,
            wifiAvailable: true,
            attachedBathroom: true,
            laundryAvailable: true,
            availableBeds: true,
            foodType: true,
            openingTime: true,
            closingTime: true,
            deliveryAvailable: true,
            latitude: true,
            longitude: true,
            availabilityStatus: true,
            educationLevel: true,
            collegeType: true,
            affiliation: true,
            programs: true,
            collegeFacilities: true,
            establishedYear: true,
            website: true,
            admissionInfo: true,
            eligibility: true,
            contactEmail: true,
            roomSharingOptions: true,
            hostelRules: true,
            hostelFacilities: true,
            rentalRules: true,
            cuisine: true,
            menuItems: true,
            priceRange: true,
            subjects: true,
            classLevels: true,
            tutorQualifications: true,
            teachingMode: true,
            tutorExperience: true,
            tutorAvailability: true,
            companyName: true,
            salaryMin: true,
            salaryMax: true,
            jobType: true,
            skills: true,
            qualifications: true,
            applicationDeadline: true,
            applicationInstructions: true,
            applicationUrl: true,
            applicationEmail: true,
            serviceCategories: true,
            serviceArea: true,
            serviceAvailability: true,
            createdAt: true,
          },
        }),
        prisma.listing.count({ where }),
        prisma.listing.findMany({
          where: { status: "APPROVED" },
          select: { city: true },
          distinct: ["city"],
          orderBy: { city: "asc" },
        }),
        prisma.listing.findMany({
          where: { status: "APPROVED" },
          select: { category: true },
          distinct: ["category"],
          orderBy: { category: "asc" },
        }),
        "LOCAL_SERVICE",
      ])

    const formattedListings = listings.map((listing) => ({
      ...listing,
      distanceKm:
        query.latitude !== undefined &&
        query.longitude !== undefined &&
        listing.latitude !== null &&
        listing.longitude !== null
          ? haversineKm(
              query.latitude,
              query.longitude,
              listing.latitude,
              listing.longitude
            )
          : null,
      images:
        listing.images.length > 0
          ? listing.images
          : listing.image
            ? [listing.image]
            : [],
    }));

    return NextResponse.json({
      listings: formattedListings,
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages: Math.ceil(total / query.pageSize),
      },
      cities: cityRows.map((row) => row.city),
      categories: categoryRows.map((row) => row.category),
    });
  } catch (error) {
    console.error("Fetch listings error:", error);

    return NextResponse.json(
      { message: "Unable to fetch listings." },
      { status: 500 }
    );
  }
}
