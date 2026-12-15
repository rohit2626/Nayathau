import type { ListingCategory, ListingStatus } from "@/generated/prisma/enums";

export function createUser(
  overrides: Partial<{
    id: string;
    name: string;
    email: string;
    passwordHash: string;
    phone: string | null;
    role: "USER" | "ADMIN";
    sessionVersion: number;
    createdAt: Date;
    updatedAt: Date;
  }> = {}
) {
  return {
    id: "user-1",
    name: "Test User",
    email: "test@example.com",
    passwordHash: "hashed-password",
    phone: null,
    role: "USER" as const,
    sessionVersion: 0,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}

export function createListing(
  overrides: Partial<{
    id: string;
    title: string;
    description: string;
    category: ListingCategory;
    price: string | null;
    address: string;
    city: string;
    image: string | null;
    images: string[];
    phone: string | null;
    status: ListingStatus;
    ownerId: string;
    createdAt: Date;
    updatedAt: Date;
  }> = {}
) {
  return {
    id: "listing-1",
    title: "Test Listing",
    description: "A test listing description.",
    category: "ROOM" as ListingCategory,
    price: "10000",
    address: "Test Address",
    city: "Kathmandu",
    image: null,
    images: [],
    phone: null,
    status: "APPROVED" as ListingStatus,
    ownerId: "user-1",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}

export function createFavorite(
  overrides: Partial<{
    id: string;
    userId: string;
    listingId: string;
    createdAt: Date;
  }> = {}
) {
  return {
    id: "favorite-1",
    userId: "user-1",
    listingId: "listing-1",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}
