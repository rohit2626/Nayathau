import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  prisma: {
    favorite: {
      findMany: vi.fn(),
      upsert: vi.fn(),
      deleteMany: vi.fn(),
    },
    listing: {
      findFirst: vi.fn(),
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

import {
  DELETE as removeFavorite,
  GET as listFavorites,
  POST as addFavorite,
} from "@/app/api/favorites/route";

function jsonRequest(url: string, method: string, body: object) {
  return new Request(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }) as unknown as NextRequest;
}

describe("favorites regression baseline", () => {
  beforeEach(() => {
    mocks.verifySession.mockResolvedValue({ userId: "user-1" });
    mocks.connection.mockResolvedValue(undefined);
  });

  it("lists favorites for the authenticated user", async () => {
    mocks.prisma.favorite.findMany.mockResolvedValue([]);

    const response = await listFavorites();

    expect(response.status).toBe(200);
    expect(mocks.prisma.favorite.findMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      include: expect.any(Object),
      orderBy: { createdAt: "desc" },
    });
  });

  it("adds an approved listing to favorites", async () => {
    mocks.prisma.listing.findFirst.mockResolvedValue({ id: "listing-1" });
    mocks.prisma.favorite.upsert.mockResolvedValue({
      id: "favorite-1",
      userId: "user-1",
      listingId: "listing-1",
    });

    const response = await addFavorite(
      jsonRequest("http://localhost/api/favorites", "POST", {
        listingId: "listing-1",
      })
    );

    expect(response.status).toBe(201);
    expect(mocks.prisma.favorite.upsert).toHaveBeenCalledWith({
      where: {
        userId_listingId: {
          userId: "user-1",
          listingId: "listing-1",
        },
      },
      update: {},
      create: {
        userId: "user-1",
        listingId: "listing-1",
      },
    });
  });

  it("removes a favorite for the authenticated user", async () => {
    mocks.prisma.favorite.deleteMany.mockResolvedValue({ count: 1 });

    const response = await removeFavorite(
      jsonRequest("http://localhost/api/favorites", "DELETE", {
        listingId: "listing-1",
      })
    );

    expect(response.status).toBe(200);
    expect(mocks.prisma.favorite.deleteMany).toHaveBeenCalledWith({
      where: {
        userId: "user-1",
        listingId: "listing-1",
      },
    });
  });

  it("rejects unauthenticated favorite requests", async () => {
    mocks.verifySession.mockResolvedValue(null);

    const response = await listFavorites();

    expect(response.status).toBe(401);
  });
});
