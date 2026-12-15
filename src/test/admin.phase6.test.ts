import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  prisma: {
    $transaction: vi.fn(),
    user: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
    },
    listing: {
      findMany: vi.fn(),
      updateMany: vi.fn(),
      count: vi.fn(),
    },
    enquiry: {
      count: vi.fn(),
    },
    listingReport: {
      count: vi.fn(),
    },
    listingVerificationRequest: {
      count: vi.fn(),
    },
    listingStatusHistory: {
      create: vi.fn(),
    },
    adminAuditLog: {
      create: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
    },
  },
  requireAdmin: vi.fn(),
  verifySession: vi.fn(),
  deleteSession: vi.fn(),
  comparePassword: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));
vi.mock("@/lib/authz", () => ({
  requireAdmin: mocks.requireAdmin,
}));
vi.mock("@/lib/auth", () => ({
  verifySession: mocks.verifySession,
  deleteSession: mocks.deleteSession,
}));
vi.mock("@/lib/password", () => ({
  comparePassword: mocks.comparePassword,
  passwordByteLength: (password: string) =>
    new TextEncoder().encode(password).byteLength,
}));

import {
  GET as getUsers,
  PATCH as updateUser,
} from "@/app/api/admin/users/route";
import {
  GET as getListings,
  POST as bulkUpdateListings,
} from "@/app/api/admin/listings/route";
import {
  GET as getAuditLogs,
} from "@/app/api/admin/audit-logs/route";
import {
  DELETE as deleteAccount,
} from "@/app/api/profile/account/route";
import {
  GET as getDashboard,
} from "@/app/api/admin/dashboard/route";

describe("Phase 6 advanced admin system", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockResolvedValue({
      userId: "admin-1",
    });
    mocks.verifySession.mockResolvedValue({
      userId: "admin-1",
    });
    mocks.comparePassword.mockResolvedValue(true);
    mocks.prisma.$transaction.mockImplementation(
      async (callback: (tx: unknown) => unknown) =>
        callback(mocks.prisma)
    );
  });

  it("rejects unauthorized user management access", async () => {
    mocks.requireAdmin.mockResolvedValue(null);

    const response = await getUsers(
      new NextRequest("http://localhost/api/admin/users")
    );

    expect(response.status).toBe(403);
  });

  it("suspends a user and invalidates their session", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      role: "USER",
      status: "ACTIVE",
    });
    mocks.prisma.user.update.mockResolvedValue({
      id: "user-1",
      name: "Test User",
      email: "test@example.com",
      role: "USER",
      status: "SUSPENDED",
    });

    const response = await updateUser(
      new NextRequest("http://localhost/api/admin/users", {
        method: "PATCH",
        body: JSON.stringify({
          userId: "cm00000000000000000000001",
          action: "SUSPEND",
        }),
      })
    );

    expect(response.status).toBe(200);
    expect(mocks.prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "SUSPENDED",
          sessionVersion: { increment: 1 },
        }),
      })
    );
  });

  it("prevents an admin from suspending themselves", async () => {
    mocks.requireAdmin.mockResolvedValue({
      userId: "cm00000000000000000000001",
    });
    mocks.prisma.user.findUnique.mockResolvedValue({
      id: "cm00000000000000000000001",
      role: "ADMIN",
      status: "ACTIVE",
    });

    const response = await updateUser(
      new NextRequest("http://localhost/api/admin/users", {
        method: "PATCH",
        body: JSON.stringify({
          userId: "cm00000000000000000000001",
          action: "SUSPEND",
        }),
      })
    );

    expect(response.status).toBe(400);
  });

  it("protects the last active admin", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({
      id: "admin-2",
      role: "ADMIN",
      status: "ACTIVE",
    });
    mocks.prisma.user.count.mockResolvedValue(1);

    const response = await updateUser(
      new NextRequest("http://localhost/api/admin/users", {
        method: "PATCH",
        body: JSON.stringify({
          userId: "cm00000000000000000000002",
          action: "SUSPEND",
        }),
      })
    );

    expect(response.status).toBe(409);
  });

  it("reactivates a suspended user", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      role: "USER",
      status: "SUSPENDED",
    });
    mocks.prisma.user.update.mockResolvedValue({
      id: "user-1",
      name: "Test User",
      email: "test@example.com",
      role: "USER",
      status: "ACTIVE",
    });

    const response = await updateUser(
      new NextRequest("http://localhost/api/admin/users", {
        method: "PATCH",
        body: JSON.stringify({
          userId: "cm00000000000000000000001",
          action: "REACTIVATE",
        }),
      })
    );

    expect(response.status).toBe(200);
    expect(mocks.prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { status: "ACTIVE" },
      })
    );
  });

  it("bulk updates only pending listings", async () => {
    mocks.prisma.listing.findMany.mockResolvedValue([
      {
        id: "cm00000000000000000000001",
        status: "PENDING",
      },
    ]);
    mocks.prisma.listing.updateMany.mockResolvedValue({
      count: 1,
    });

    const response = await bulkUpdateListings(
      new NextRequest("http://localhost/api/admin/listings", {
        method: "POST",
        body: JSON.stringify({
          listingIds: [
            "cm00000000000000000000001",
            "cm00000000000000000000002",
          ],
          status: "APPROVED",
        }),
      })
    );

    expect(response.status).toBe(200);
    expect(mocks.prisma.listing.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "cm00000000000000000000001",
          status: "PENDING",
        },
      })
    );
  });

  it("prevents unauthorized audit log access", async () => {
    mocks.requireAdmin.mockResolvedValue(null);

    const response = await getAuditLogs(
      new NextRequest("http://localhost/api/admin/audit-logs")
    );

    expect(response.status).toBe(403);
  });

  it("returns audit logs only to authorized admins", async () => {
    mocks.prisma.adminAuditLog.findMany.mockResolvedValue([]);
    mocks.prisma.adminAuditLog.count.mockResolvedValue(0);

    const response = await getAuditLogs(
      new NextRequest("http://localhost/api/admin/audit-logs")
    );

    expect(response.status).toBe(200);
    expect(mocks.prisma.adminAuditLog.findMany).toHaveBeenCalled();
  });

  it("rejects invalid listing pagination", async () => {
    const response = await getListings(
      new NextRequest(
        "http://localhost/api/admin/listings?page=invalid"
      )
    );

    expect(response.status).toBe(400);
  });

  it("rejects invalid user pagination", async () => {
    const response = await getUsers(
      new NextRequest(
        "http://localhost/api/admin/users?limit=51"
      )
    );

    expect(response.status).toBe(400);
  });

  it("rejects invalid audit-log pagination", async () => {
    const response = await getAuditLogs(
      new NextRequest(
        "http://localhost/api/admin/audit-logs?page=NaN"
      )
    );

    expect(response.status).toBe(400);
  });

  it("uses active report statuses for dashboard statistics", async () => {
    mocks.prisma.user.count.mockResolvedValue(0);
    mocks.prisma.listing.count.mockResolvedValue(0);
    mocks.prisma.enquiry.count.mockResolvedValue(0);
    mocks.prisma.listingReport.count.mockResolvedValue(0);
    mocks.prisma.listingVerificationRequest.count.mockResolvedValue(0);
    mocks.prisma.adminAuditLog.findMany.mockResolvedValue([]);

    const response = await getDashboard();

    expect(response.status).toBe(200);
    expect(mocks.prisma.listingReport.count).toHaveBeenCalledWith({
      where: {
        status: {
          in: ["OPEN", "REVIEWED"],
        },
      },
    });
  });

  it("protects the last active admin from account deletion", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({
      passwordHash: "hash",
      status: "ACTIVE",
      role: "ADMIN",
    });
    mocks.prisma.user.count.mockResolvedValue(1);

    const response = await deleteAccount(
      new Request("http://localhost/api/profile/account", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          password: "Password123!",
        }),
      })
    );

    expect(response.status).toBe(409);
    expect(mocks.deleteSession).not.toHaveBeenCalled();
  });
});
