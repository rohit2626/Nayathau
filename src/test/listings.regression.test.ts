import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  prisma: {
    $transaction: vi.fn(),
    user: {
      findUnique: vi.fn(),
    },
    listing: {
      findMany: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      findFirst: vi.fn(),
      updateMany: vi.fn(),
      findUnique: vi.fn(),
      deleteMany: vi.fn(),
    },
    uploadedImage: {
      updateMany: vi.fn(),
    },
    listingStatusHistory: {
      create: vi.fn(),
    },
    adminAuditLog: {
      create: vi.fn(),
    },
  },
  verifySession: vi.fn(),
  connection: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));
vi.mock("@/lib/auth", () => ({
  verifySession: mocks.verifySession,
}));
vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();

  return {
    ...actual,
    connection: mocks.connection,
  };
});

import { GET as publicListings, POST as createListing } from "@/app/api/listings/route";
import {
  PATCH as updateListing,
  DELETE as deleteListing,
} from "@/app/api/listings/[id]/route";
import { GET as myListings } from "@/app/api/listings/my/route";
import {
  GET as adminListings,
  PATCH as adminUpdateListing,
} from "@/app/api/admin/listings/route";

describe("listing regression baseline", () => {
  beforeEach(() => {
    mocks.verifySession.mockResolvedValue({ userId: "user-1" });
    mocks.connection.mockResolvedValue(undefined);
    mocks.prisma.$transaction.mockImplementation(
      async (callback: (tx: unknown) => unknown) =>
        callback(mocks.prisma)
    );
    mocks.prisma.listing.count.mockResolvedValue(0);
  });

  it("returns only approved listings", async () => {
    mocks.prisma.listing.findMany.mockResolvedValue([]);

    const response = await publicListings(
      new NextRequest("http://localhost/api/listings")
    );

    expect(response.status).toBe(200);
    expect(mocks.prisma.listing.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: "APPROVED" },
        orderBy: { createdAt: "desc" },
        skip: 0,
        take: 12,
      })
    );
  });

  it("creates a pending listing for the authenticated owner", async () => {
    mocks.prisma.listing.create.mockResolvedValue({
      id: "listing-1",
      status: "PENDING",
    });

    const response = await createListing(
      new Request("http://localhost/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Room near college",
          description: "A clean room near the college.",
          category: "ROOM",
          price: 10000,
          address: "Test Address",
          city: "Kathmandu",
          roomType: "SINGLE",
          latitude: 27.7,
          longitude: 85.3,
        }),
      })
    );

    expect(response.status).toBe(201);
    expect(mocks.prisma.listing.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        ownerId: "user-1",
        category: "ROOM",
        roomType: "SINGLE",
      }),
    });
  });

  it("rejects incomplete college category details", async () => {
    const response = await createListing(
      new Request("http://localhost/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Test College",
          description: "A test college profile.",
          category: "COLLEGE",
          address: "Test Address",
          city: "Kathmandu",
          educationLevel: "COLLEGE",
          programs: [],
        }),
      })
    );

    expect(response.status).toBe(400);
    expect(mocks.prisma.listing.create).not.toHaveBeenCalled();
  });

  it("creates a local service listing with category details", async () => {
    mocks.prisma.listing.create.mockResolvedValue({
      id: "listing-local",
      category: "LOCAL_SERVICE",
      status: "PENDING",
    });

    const response = await createListing(
      new Request("http://localhost/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Home Repair Service",
          description: "Reliable local repair services.",
          category: "LOCAL_SERVICE",
          address: "Test Address",
          city: "Kathmandu",
          serviceCategories: ["Repair", "Maintenance"],
          serviceArea: "Kathmandu",
          availabilityStatus: "AVAILABLE",
        }),
      })
    );

    expect(response.status).toBe(201);
    expect(mocks.prisma.listing.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        category: "LOCAL_SERVICE",
        serviceCategories: ["Repair", "Maintenance"],
        serviceArea: "Kathmandu",
        availabilityStatus: "AVAILABLE",
      }),
    });
  });

  it.each([
    [
      "COLLEGE",
      {
        educationLevel: "COLLEGE",
        programs: ["BSc CSIT"],
      },
    ],
    [
      "HOSTEL",
      {
        hostelGender: "BOYS",
        roomSharingOptions: ["Single", "Sharing"],
      },
    ],
    [
      "ROOM",
      {
        roomType: "SINGLE",
        rentalRules: ["No smoking"],
      },
    ],
    [
      "FOOD",
      {
        foodType: "RESTAURANT",
        openingTime: "09:00",
        closingTime: "21:00",
        cuisine: ["Nepali"],
      },
    ],
    [
      "TUITION",
      {
        subjects: ["Mathematics"],
        teachingMode: "ONLINE",
      },
    ],
    [
      "JOB",
      {
        companyName: "Test Company",
        jobType: "FULL_TIME",
        applicationDeadline: "2026-12-31T12:00",
      },
    ],
  ])(
    "creates a valid %s category listing",
    async (category, categoryPayload) => {
      mocks.prisma.listing.create.mockResolvedValue({
        id: `listing-${category}`,
        category,
        status: "PENDING",
      });

      const response = await createListing(
        new Request("http://localhost/api/listings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: `Test ${category}`,
            description: `A test ${category} listing.`,
            category,
            address: "Test Address",
            city: "Kathmandu",
            ...categoryPayload,
          }),
        })
      );

      expect(response.status).toBe(201);
      const expectedCategoryPayload =
        category === "JOB"
          ? {
              ...categoryPayload,
              applicationDeadline: expect.any(Date),
            }
          : categoryPayload;

      expect(mocks.prisma.listing.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          category,
          ...expectedCategoryPayload,
        }),
      });
    }
  );

  it("updates only the authenticated owner's listing and resets status", async () => {
    mocks.prisma.listing.findFirst.mockResolvedValue({
      id: "listing-1",
      category: "ROOM",
      hostelGender: null,
      roomType: "SINGLE",
      deposit: null,
      foodAvailable: false,
      wifiAvailable: false,
      attachedBathroom: false,
      laundryAvailable: false,
      availableBeds: null,
      foodType: null,
      openingTime: null,
      closingTime: null,
      deliveryAvailable: false,
      latitude: null,
      longitude: null,
    });

    mocks.prisma.listing.updateMany.mockResolvedValue({ count: 1 });
    mocks.prisma.listing.findUnique.mockResolvedValue({
      id: "listing-1",
      status: "PENDING",
    });

    const response = await updateListing(
      new Request("http://localhost/api/listings/listing-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Updated room" }),
      }),
      { params: Promise.resolve({ id: "listing-1" }) }
    );

    expect(response.status).toBe(200);
    expect(mocks.prisma.listing.updateMany).toHaveBeenCalledWith({
      where: {
        id: "listing-1",
        ownerId: "user-1",
      },
      data: expect.objectContaining({
        title: "Updated room",
        status: "PENDING",
      }),
    });
  });

  it.each([
    [
      "COLLEGE",
      {
        educationLevel: "COLLEGE",
        programs: ["BSc CSIT"],
      },
      { educationLevel: "COLLEGE", programs: ["BSc CSIT"] },
    ],
    [
      "HOSTEL",
      {
        hostelGender: "BOYS",
        roomSharingOptions: ["Sharing"],
      },
      { hostelGender: "BOYS", roomSharingOptions: ["Sharing"] },
    ],
    [
      "ROOM",
      {
        roomType: "SINGLE",
        rentalRules: ["No smoking"],
      },
      { roomType: "SINGLE", rentalRules: ["No smoking"] },
    ],
    [
      "FOOD",
      {
        foodType: "RESTAURANT",
        openingTime: "09:00",
        closingTime: "21:00",
        cuisine: ["Nepali"],
      },
      {
        foodType: "RESTAURANT",
        openingTime: "09:00",
        closingTime: "21:00",
        cuisine: ["Nepali"],
      },
    ],
    [
      "TUITION",
      {
        subjects: ["Mathematics"],
        teachingMode: "ONLINE",
      },
      { subjects: ["Mathematics"], teachingMode: "ONLINE" },
    ],
    [
      "JOB",
      {
        companyName: "Test Company",
        jobType: "FULL_TIME",
        applicationDeadline: "2026-12-31T12:00",
      },
      {
        companyName: "Test Company",
        jobType: "FULL_TIME",
        applicationDeadline: expect.any(Date),
      },
    ],
    [
      "LOCAL_SERVICE",
      {
        serviceCategories: ["Repair"],
      },
      { serviceCategories: ["Repair"] },
    ],
  ])(
    "updates valid %s category details",
    async (category, categoryPayload, expectedPayload) => {
      mocks.prisma.listing.findFirst.mockResolvedValue({
        id: "listing-1",
        category,
        hostelGender: null,
        roomType: null,
        deposit: null,
        foodAvailable: false,
        wifiAvailable: false,
        attachedBathroom: false,
        laundryAvailable: false,
        availableBeds: null,
        foodType: null,
        openingTime: null,
        closingTime: null,
        deliveryAvailable: false,
        latitude: null,
        longitude: null,
      });
      mocks.prisma.listing.updateMany.mockResolvedValue({ count: 1 });
      mocks.prisma.listing.findUnique.mockResolvedValue({
        id: "listing-1",
        category,
        status: "PENDING",
      });

      const response = await updateListing(
        new Request("http://localhost/api/listings/listing-1", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(categoryPayload),
        }),
        { params: Promise.resolve({ id: "listing-1" }) }
      );

      expect(response.status).toBe(200);
      expect(mocks.prisma.listing.updateMany).toHaveBeenCalledWith({
        where: {
          id: "listing-1",
          ownerId: "user-1",
        },
        data: expect.objectContaining(expectedPayload),
      });
    }
  );

  it("deletes only the authenticated owner's listing", async () => {
    mocks.prisma.listing.findFirst.mockResolvedValue({
      id: "listing-1",
    });

    mocks.prisma.uploadedImage.updateMany.mockResolvedValue({
      count: 0,
    });
    mocks.prisma.listing.deleteMany.mockResolvedValue({ count: 1 });

    const response = await deleteListing(
      new Request("http://localhost/api/listings/listing-1", {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: "listing-1" }) }
    );

    expect(response.status).toBe(200);
    expect(mocks.prisma.listing.deleteMany).toHaveBeenCalledWith({
      where: {
        id: "listing-1",
        ownerId: "user-1",
      },
    });
  });

  it("rejects unauthorized listing edits", async () => {
    mocks.verifySession.mockResolvedValue(null);

    const response = await updateListing(
      new Request("http://localhost/api/listings/listing-1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Updated room" }),
      }),
      { params: Promise.resolve({ id: "listing-1" }) }
    );

    expect(response.status).toBe(401);
  });

  it("filters listings by category-specific fields", async () => {
    const response = await publicListings(
      new NextRequest(
        "http://localhost/api/listings?category=TUITION&teachingMode=ONLINE"
      )
    );

    expect(response.status).toBe(200);
    expect(mocks.prisma.listing.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: "APPROVED",
          category: "TUITION",
          teachingMode: "ONLINE",
        }),
      })
    );
  });

  it("lists only the authenticated user's listings", async () => {
    mocks.prisma.listing.findMany.mockResolvedValue([]);

    const response = await myListings();

    expect(response.status).toBe(200);
    expect(mocks.prisma.listing.findMany).toHaveBeenCalledWith({
      where: { ownerId: "user-1" },
      orderBy: { createdAt: "desc" },
    });
  });

  it("allows an admin to fetch pending listings", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({
      role: "ADMIN",
      status: "ACTIVE",
    });
    mocks.prisma.listing.findMany.mockResolvedValue([]);

    const response = await adminListings();

    expect(response.status).toBe(200);
    expect(mocks.prisma.listing.findMany).toHaveBeenCalledWith({
      where: { status: "PENDING" },
      include: {
        owner: {
          select: {
            name: true,
            email: true,
            phone: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  });

  it("allows an admin to approve a pending listing", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({
      role: "ADMIN",
      status: "ACTIVE",
    });
    mocks.prisma.listing.updateMany.mockResolvedValue({ count: 1 });
    mocks.prisma.listing.findUnique
      .mockResolvedValueOnce({
        id: "cm00000000000000000000001",
        status: "PENDING",
      })
      .mockResolvedValueOnce({
        id: "cm00000000000000000000001",
        status: "APPROVED",
      });

    const response = await adminUpdateListing(
      new NextRequest("http://localhost/api/admin/listings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: "cm00000000000000000000001",
          status: "APPROVED",
        }),
      })
    );

    expect(response.status).toBe(200);
    expect(mocks.prisma.listing.updateMany).toHaveBeenCalledWith({
      where: {
        id: "cm00000000000000000000001",
        status: "PENDING",
      },
      data: {
        status: "APPROVED",
        rejectionReason: null,
      },
    });
  });
});
