
import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";
import {
  ListingImageOwnershipError,
  updateListingImages,
} from "@/lib/listing-images";
import {
  categoryData,
  categoryFieldsUpdateShape,
  validateCategoryFields,
} from "@/lib/listing-category-fields";

type Props = {
  params: Promise<{ id: string }>;
};

const listingSchema = z
  .object({
    title: z.string().trim().min(3).max(120).optional(),
    description: z.string().trim().min(10).max(3000).optional(),

    category: z.enum([
      "COLLEGE",
      "HOSTEL",
      "ROOM",
      "FOOD",
      "TUITION",
      "JOB",
      "LOCAL_SERVICE",
    ]).optional(),

    price: z.number().positive().nullable().optional(),
    address: z.string().trim().min(3).max(200).optional(),
    city: z.string().trim().min(2).max(100).optional(),

    image: z.string().url().nullable().optional(),
    images: z.array(z.string().url()).max(10).optional(),

    phone: z.string().trim().max(20).nullable().optional(),

    // Hostel details
    hostelGender: z
      .enum(["BOYS", "GIRLS", "UNISEX"])
      .nullable()
      .optional(),

    // Room details
    roomType: z
      .enum(["SINGLE", "SHARING", "FLAT", "PG"])
      .nullable()
      .optional(),

    deposit: z.number().nonnegative().nullable().optional(),

    foodAvailable: z.boolean().optional(),
    wifiAvailable: z.boolean().optional(),
    attachedBathroom: z.boolean().optional(),
    laundryAvailable: z.boolean().optional(),

    availableBeds: z.number().int().positive().nullable().optional(),

    // Food Finder details
    foodType: z
      .enum(["RESTAURANT", "CAFE", "MESS", "FAST_FOOD"])
      .nullable()
      .optional(),

    openingTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .nullable()
      .optional(),

    closingTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .nullable()
      .optional(),

    deliveryAvailable: z.boolean().optional(),

    // GPS
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
  })
  .extend(categoryFieldsUpdateShape)
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required.",
  })
  .superRefine((data, ctx) => {
    const hasLatitude = data.latitude !== undefined;
    const hasLongitude = data.longitude !== undefined;

    if (hasLatitude !== hasLongitude) {
      ctx.addIssue({
        code: "custom",
        message: "Latitude and longitude must be provided together.",
        path: ["latitude"],
      });
    }
  });

export async function PATCH(request: Request, { params }: Props) {
  try {
    const session = await verifySession();

    if (!session) {
      return NextResponse.json(
        { message: "Please login first." },
        { status: 401 }
      );
    }

    const { id } = await params;

    const body = await request.json().catch(() => null);
    const result = listingSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          message: "Invalid listing details.",
          errors: result.error.flatten(),
        },
        { status: 400 }
      );
    }

    const data = result.data;

    // Verify ownership and get existing details.
    const existing = await prisma.listing.findFirst({
      where: {
        id,
        ownerId: session.userId,
      },
      select: {
        id: true,
        category: true,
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
      },
    });

    if (!existing) {
      return NextResponse.json(
        { message: "Listing not found or you are not the owner." },
        { status: 404 }
      );
    }

    const finalCategory = data.category ?? existing.category;
    const mergedCategoryData = {
      ...existing,
      ...data,
      category: finalCategory,
    };

    const categoryIssues: Array<{
      code: "custom";
      path: (string | number)[];
      message: string;
    }> = [];

    validateCategoryFields(
      mergedCategoryData as never,
      {
        addIssue: (issue: {
          code: "custom";
          path: (string | number)[];
          message: string;
        }) => categoryIssues.push(issue),
      } as never
    );

    if (categoryIssues.length > 0) {
      return NextResponse.json(
        { message: categoryIssues[0].message },
        { status: 400 }
      );
    }

    const finalHostelGender =
      data.hostelGender !== undefined
        ? data.hostelGender
        : existing.hostelGender;

    const finalRoomType =
      data.roomType !== undefined
        ? data.roomType
        : existing.roomType;

    const finalFoodType =
      data.foodType !== undefined
        ? data.foodType
        : existing.foodType;

    const finalOpeningTime =
      data.openingTime !== undefined
        ? data.openingTime
        : existing.openingTime;

    const finalClosingTime =
      data.closingTime !== undefined
        ? data.closingTime
        : existing.closingTime;

    // Validate final Hostel details.
    if (finalCategory === "HOSTEL" && !finalHostelGender) {
      return NextResponse.json(
        { message: "Please select the hostel gender type." },
        { status: 400 }
      );
    }

    // Validate final Room details.
    if (finalCategory === "ROOM" && !finalRoomType) {
      return NextResponse.json(
        { message: "Please select the room type." },
        { status: 400 }
      );
    }

    // Validate final Food details.
    if (finalCategory === "FOOD") {
      if (!finalFoodType) {
        return NextResponse.json(
          { message: "Please select a food business type." },
          { status: 400 }
        );
      }

      if (!finalOpeningTime || !finalClosingTime) {
        return NextResponse.json(
          { message: "Opening time and closing time are required." },
          { status: 400 }
        );
      }
    }

    const isAccommodation =
      finalCategory === "HOSTEL" || finalCategory === "ROOM";

    const isFood = finalCategory === "FOOD";

    const listing = await prisma.$transaction(async (tx) => {
      if (data.images !== undefined) {
        await updateListingImages(
          tx,
          session.userId,
          id,
          data.images
        );
      }

      const updated = await tx.listing.updateMany({
        where: {
          id,
          ownerId: session.userId,
        },
        data: {
        ...data,
        ...categoryData(finalCategory, mergedCategoryData as never),

        category: finalCategory,

        // GPS
        latitude:
          data.latitude !== undefined
            ? data.latitude
            : existing.latitude,

        longitude:
          data.longitude !== undefined
            ? data.longitude
            : existing.longitude,

        // Hostel
        hostelGender:
          finalCategory === "HOSTEL"
            ? finalHostelGender
            : null,

        // Room
        roomType:
          finalCategory === "ROOM"
            ? finalRoomType
            : null,

        // Accommodation details
        deposit: isAccommodation
          ? data.deposit !== undefined
            ? data.deposit
            : existing.deposit
          : null,

        foodAvailable: isAccommodation
          ? data.foodAvailable ?? existing.foodAvailable
          : false,

        wifiAvailable: isAccommodation
          ? data.wifiAvailable ?? existing.wifiAvailable
          : false,

        attachedBathroom: isAccommodation
          ? data.attachedBathroom ?? existing.attachedBathroom
          : false,

        laundryAvailable: isAccommodation
          ? data.laundryAvailable ?? existing.laundryAvailable
          : false,

        availableBeds: isAccommodation
          ? data.availableBeds !== undefined
            ? data.availableBeds
            : existing.availableBeds
          : null,

        // Food Finder details
        foodType: isFood
          ? finalFoodType
          : null,

        openingTime: isFood
          ? finalOpeningTime
          : null,

        closingTime: isFood
          ? finalClosingTime
          : null,

        deliveryAvailable: isFood
          ? data.deliveryAvailable ?? existing.deliveryAvailable
          : false,

        // Require admin approval again after editing.
          status: "PENDING",
        },
      });

      if (updated.count === 0) {
        throw new ListingImageOwnershipError(
          "Listing could not be updated."
        );
      }

      return tx.listing.findUnique({
        where: { id },
      });
    });

    return NextResponse.json({
      message:
        "Listing updated successfully. It is waiting for admin approval again.",
      listing,
    });
  } catch (error) {
    console.error("Update listing error:", error);

    if (error instanceof ListingImageOwnershipError) {
      return NextResponse.json(
        { message: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { message: "Unable to update listing." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, { params }: Props) {
  try {
    const session = await verifySession();

    if (!session) {
      return NextResponse.json(
        { message: "Please login first." },
        { status: 401 }
      );
    }

    const { id } = await params;

    const deleted = await prisma.$transaction(async (tx) => {
      const listing = await tx.listing.findFirst({
        where: {
          id,
          ownerId: session.userId,
        },
        select: { id: true },
      });

      if (!listing) {
        return 0;
      }

      await tx.uploadedImage.updateMany({
        where: {
          ownerId: session.userId,
          listingId: id,
          status: "ATTACHED",
        },
        data: {
          status: "ORPHANED",
          listingId: null,
          attachedAt: null,
          expiresAt: new Date(),
        },
      });

      const result = await tx.listing.deleteMany({
        where: {
          id,
          ownerId: session.userId,
        },
      });

      return result.count;
    });

    if (deleted === 0) {
      return NextResponse.json(
        { message: "Listing not found or you are not the owner." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: "Listing deleted successfully.",
    });
  } catch (error) {
    console.error("Delete listing error:", error);

    return NextResponse.json(
      { message: "Unable to delete listing." },
      { status: 500 }
    );
  }
}
