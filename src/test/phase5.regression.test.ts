import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  prisma: {
    $transaction: vi.fn(),
    user: {
      findUnique: vi.fn(),
    },
    enquiry: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    listingVerificationRequest: {
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    listing: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    listingReport: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
    },
    notification: {
      findMany: vi.fn(),
      updateMany: vi.fn(),
    },
    adminAuditLog: {
      create: vi.fn(),
    },
  },
  requireSession: vi.fn(),
  requireAdmin: vi.fn(),
  consumeRateLimit: vi.fn(),
  getTrustedIp: vi.fn(),
  hmacIdentifier: vi.fn(),
  createNotification: vi.fn(),
  enqueueNotificationEmail: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));
vi.mock("@/lib/authz", () => ({
  requireSession: mocks.requireSession,
  requireAdmin: mocks.requireAdmin,
}));
vi.mock("@/lib/security-rate-limit", () => ({
  consumeRateLimit: mocks.consumeRateLimit,
  RateLimitUnavailableError: class extends Error {},
}));
vi.mock("@/lib/trusted-ip", () => ({
  getTrustedIp: mocks.getTrustedIp,
}));
vi.mock("@/lib/tokens", () => ({
  hmacIdentifier: mocks.hmacIdentifier,
}));
vi.mock("@/lib/notifications", () => ({
  createNotification: mocks.createNotification,
  enqueueNotificationEmail: mocks.enqueueNotificationEmail,
}));

import {
  POST as createEnquiry,
} from "@/app/api/enquiries/route";
import {
  GET as getEnquiry,
  PATCH as updateEnquiry,
} from "@/app/api/enquiries/[id]/route";
import {
  GET as getReports,
  POST as createReport,
} from "@/app/api/reports/route";
import {
  GET as getNotifications,
} from "@/app/api/notifications/route";
import {
  PATCH as decideVerification,
} from "@/app/api/admin/verifications/route";
import {
  PATCH as decideReport,
} from "@/app/api/admin/reports/route";
import {
  updateReportsAfterDecision,
} from "@/app/admin/reports/page";
import {
  getVerificationRequestViewState,
} from "@/components/listings/VerificationRequestForm";

describe("Phase 5 trust system", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireSession.mockResolvedValue({
      userId: "user-1",
    });
    mocks.requireAdmin.mockResolvedValue({
      userId: "admin-1",
    });
    mocks.getTrustedIp.mockReturnValue("203.0.113.10");
    mocks.hmacIdentifier.mockImplementation(
      (value: string) => `hash:${value}`
    );
    mocks.consumeRateLimit.mockResolvedValue({
      allowed: true,
      retryAfterSeconds: 0,
    });
    mocks.prisma.$transaction.mockImplementation(
      async (callback: (tx: unknown) => unknown) =>
        callback(mocks.prisma)
    );
  });

  it("rejects unauthenticated enquiry creation", async () => {
    mocks.requireSession.mockResolvedValue(null);

    const response = await createEnquiry(
      new NextRequest("http://localhost/api/enquiries", {
        method: "POST",
        body: JSON.stringify({
          listingId: "cm00000000000000000000001",
          subject: "Room enquiry",
          message: "Is this room available?",
          contactPreference: "IN_APP",
        }),
      })
    );

    expect(response.status).toBe(401);
  });

  it("creates an enquiry for an approved listing", async () => {
    mocks.prisma.listing.findUnique.mockResolvedValue({
      id: "cm00000000000000000000001",
      title: "Room near college",
      status: "APPROVED",
      ownerId: "owner-1",
      owner: { email: "owner@example.com" },
    });
    mocks.prisma.user.findUnique.mockResolvedValue({
      phone: null,
    });
    mocks.prisma.enquiry.create.mockResolvedValue({
      id: "cm00000000000000000000002",
    });

    const response = await createEnquiry(
      new NextRequest("http://localhost/api/enquiries", {
        method: "POST",
        body: JSON.stringify({
          listingId: "cm00000000000000000000001",
          subject: "Room enquiry",
          message: "Is this room available?",
          contactPreference: "IN_APP",
        }),
      })
    );

    expect(response.status).toBe(201);
    expect(mocks.prisma.enquiry.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          senderId: "user-1",
          ownerId: "owner-1",
        }),
      })
    );
  });

  it("does not expose another user's enquiry", async () => {
    mocks.prisma.enquiry.findUnique.mockResolvedValue({
      id: "cm00000000000000000000002",
      senderId: "other-user",
      ownerId: "other-owner",
      status: "NEW",
    });

    const response = await getEnquiry(
      new NextRequest("http://localhost/api/enquiries/id"),
      {
        params: Promise.resolve({
          id: "cm00000000000000000000002",
        }),
      }
    );

    expect(response.status).toBe(404);
  });

  it("allows an owner to update an enquiry status", async () => {
    mocks.prisma.enquiry.findUnique.mockResolvedValue({
      id: "cm00000000000000000000002",
      ownerId: "user-1",
      senderId: "sender-1",
      listing: { title: "Room near college" },
      sender: { email: "sender@example.com" },
    });
    mocks.prisma.enquiry.update.mockResolvedValue({
      id: "cm00000000000000000000002",
      status: "REPLIED",
    });

    const response = await updateEnquiry(
      new NextRequest("http://localhost/api/enquiries/id", {
        method: "PATCH",
        body: JSON.stringify({
          status: "REPLIED",
          ownerResponse: "Yes, it is available.",
        }),
      }),
      {
        params: Promise.resolve({
          id: "cm00000000000000000000002",
        }),
      }
    );

    expect(response.status).toBe(200);
    expect(mocks.prisma.enquiry.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "REPLIED",
          ownerResponse: "Yes, it is available.",
        }),
      })
    );
  });

  it("returns a rate-limit response when enquiry limits are exceeded", async () => {
    mocks.consumeRateLimit.mockResolvedValue({
      allowed: false,
      retryAfterSeconds: 120,
    });

    const response = await createEnquiry(
      new NextRequest("http://localhost/api/enquiries", {
        method: "POST",
        body: JSON.stringify({
          listingId: "cm00000000000000000000001",
          subject: "Room enquiry",
          message: "Is this room available?",
          contactPreference: "IN_APP",
        }),
      })
    );

    expect(response.status).toBe(429);
  });

  it("allows an authenticated user to submit a report", async () => {
    mocks.prisma.listing.findUnique.mockResolvedValue({
      id: "cm00000000000000000000001",
      ownerId: "owner-1",
      status: "APPROVED",
    });
    mocks.prisma.listingReport.findFirst.mockResolvedValue(null);
    mocks.prisma.listingReport.create.mockResolvedValue({
      id: "cm00000000000000000000003",
      listingId: "cm00000000000000000000001",
      reporterId: "user-1",
      reason: "MISLEADING",
    });

    const response = await createReport(
      new NextRequest("http://localhost/api/reports", {
        method: "POST",
        body: JSON.stringify({
          listingId: "cm00000000000000000000001",
          reason: "MISLEADING",
          description: "The listed price is incorrect.",
        }),
      })
    );

    expect(response.status).toBe(201);
    expect(mocks.prisma.listingReport.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          listingId: "cm00000000000000000000001",
          reporterId: "user-1",
          reason: "MISLEADING",
        }),
      })
    );
  });

  it("rejects unauthenticated report submission", async () => {
    mocks.requireSession.mockResolvedValue(null);

    const response = await createReport(
      new NextRequest("http://localhost/api/reports", {
        method: "POST",
        body: JSON.stringify({
          listingId: "cm00000000000000000000001",
          reason: "MISLEADING",
        }),
      })
    );

    expect(response.status).toBe(401);
  });

  it("rejects duplicate active reports", async () => {
    mocks.prisma.listing.findUnique.mockResolvedValue({
      id: "cm00000000000000000000001",
      ownerId: "owner-1",
      status: "APPROVED",
    });
    mocks.prisma.listingReport.findFirst.mockResolvedValue({
      id: "cm00000000000000000000003",
    });

    const response = await createReport(
      new NextRequest("http://localhost/api/reports", {
        method: "POST",
        body: JSON.stringify({
          listingId: "cm00000000000000000000001",
          reason: "MISLEADING",
        }),
      })
    );

    expect(response.status).toBe(409);
  });

  it("rejects reporting an owned listing", async () => {
    mocks.prisma.listing.findUnique.mockResolvedValue({
      id: "cm00000000000000000000001",
      ownerId: "user-1",
      status: "APPROVED",
    });

    const response = await createReport(
      new NextRequest("http://localhost/api/reports", {
        method: "POST",
        body: JSON.stringify({
          listingId: "cm00000000000000000000001",
          reason: "MISLEADING",
        }),
      })
    );

    expect(response.status).toBe(400);
  });

  it("rejects invalid report input", async () => {
    const response = await createReport(
      new NextRequest("http://localhost/api/reports", {
        method: "POST",
        body: JSON.stringify({
          listingId: "not-a-cuid",
          reason: "INVALID",
        }),
      })
    );

    expect(response.status).toBe(400);
  });

  it("rejects unauthorized report history access", async () => {
    mocks.requireSession.mockResolvedValue(null);

    const response = await getReports();

    expect(response.status).toBe(401);
  });

  it("returns a rate-limit response for report submission", async () => {
    mocks.consumeRateLimit.mockResolvedValue({
      allowed: false,
      retryAfterSeconds: 120,
    });

    const response = await createReport(
      new NextRequest("http://localhost/api/reports", {
        method: "POST",
        body: JSON.stringify({
          listingId: "cm00000000000000000000001",
          reason: "MISLEADING",
        }),
      })
    );

    expect(response.status).toBe(429);
  });

  it("rejects verification decisions from non-admin users", async () => {
    mocks.requireAdmin.mockResolvedValue(null);

    const response = await decideVerification(
      new NextRequest("http://localhost/api/admin/verifications", {
        method: "PATCH",
        body: JSON.stringify({
          requestId: "cm00000000000000000000003",
          status: "APPROVED",
        }),
      })
    );

    expect(response.status).toBe(403);
  });

  it("allows an admin to approve a verification request", async () => {
    mocks.prisma.listingVerificationRequest.findUnique.mockResolvedValue({
      id: "cm00000000000000000000003",
      status: "PENDING",
      listingId: "cm00000000000000000000001",
      requesterId: "owner-1",
      listing: { title: "Room near college" },
      requester: { email: "owner@example.com" },
    });
    mocks.prisma.listingVerificationRequest.updateMany.mockResolvedValue({
      count: 1,
    });

    const response = await decideVerification(
      new NextRequest("http://localhost/api/admin/verifications", {
        method: "PATCH",
        body: JSON.stringify({
          requestId: "cm00000000000000000000003",
          status: "APPROVED",
        }),
      })
    );

    expect(response.status).toBe(200);
    expect(mocks.prisma.listing.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          verificationStatus: "VERIFIED",
          verifiedById: "admin-1",
        }),
      })
    );
  });

  it("rejects concurrent verification decisions", async () => {
    mocks.prisma.listingVerificationRequest.findUnique.mockResolvedValue({
      id: "cm00000000000000000000003",
      status: "PENDING",
      listingId: "cm00000000000000000000001",
      requesterId: "owner-1",
      listing: { title: "Room near college" },
      requester: { email: "owner@example.com" },
    });
    mocks.prisma.listingVerificationRequest.updateMany.mockResolvedValue({
      count: 0,
    });

    const response = await decideVerification(
      new NextRequest("http://localhost/api/admin/verifications", {
        method: "PATCH",
        body: JSON.stringify({
          requestId: "cm00000000000000000000003",
          status: "APPROVED",
        }),
      })
    );

    expect(response.status).toBe(409);
    expect(mocks.prisma.listing.update).not.toHaveBeenCalled();
    expect(mocks.createNotification).not.toHaveBeenCalled();
  });

  it("allows an admin to review a report", async () => {
    mocks.prisma.listingReport.findUnique
      .mockResolvedValueOnce({
        id: "cm00000000000000000000003",
        listingId: "cm00000000000000000000001",
        reporterId: "reporter-1",
        status: "OPEN",
        listing: { title: "Room near college" },
        reporter: { email: "reporter@example.com" },
      })
      .mockResolvedValueOnce({
        id: "cm00000000000000000000003",
        status: "REVIEWED",
      });
    mocks.prisma.listingReport.updateMany.mockResolvedValue({
      count: 1,
    });

    const response = await decideReport(
      new NextRequest("http://localhost/api/admin/reports", {
        method: "PATCH",
        body: JSON.stringify({
          reportId: "cm00000000000000000000003",
          status: "REVIEWED",
        }),
      })
    );

    expect(response.status).toBe(200);
    expect(mocks.prisma.listingReport.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "cm00000000000000000000003",
          status: "OPEN",
        },
      })
    );
  });

  it("rejects concurrent report decisions", async () => {
    mocks.prisma.listingReport.findUnique.mockResolvedValue({
      id: "cm00000000000000000000003",
      listingId: "cm00000000000000000000001",
      reporterId: "reporter-1",
      status: "OPEN",
      listing: { title: "Room near college" },
      reporter: { email: "reporter@example.com" },
    });
    mocks.prisma.listingReport.updateMany.mockResolvedValue({
      count: 0,
    });

    const response = await decideReport(
      new NextRequest("http://localhost/api/admin/reports", {
        method: "PATCH",
        body: JSON.stringify({
          reportId: "cm00000000000000000000003",
          status: "REVIEWED",
        }),
      })
    );

    expect(response.status).toBe(409);
    expect(mocks.createNotification).not.toHaveBeenCalled();
    expect(mocks.prisma.adminAuditLog.create).not.toHaveBeenCalled();
  });

  it("rejects a duplicate report decision for the same status", async () => {
    mocks.prisma.listingReport.findUnique.mockResolvedValue({
      id: "cm00000000000000000000003",
      listingId: "cm00000000000000000000001",
      reporterId: "reporter-1",
      status: "REVIEWED",
      listing: { title: "Room near college" },
      reporter: { email: "reporter@example.com" },
    });

    const response = await decideReport(
      new NextRequest("http://localhost/api/admin/reports", {
        method: "PATCH",
        body: JSON.stringify({
          reportId: "cm00000000000000000000003",
          status: "REVIEWED",
        }),
      })
    );

    expect(response.status).toBe(409);
    expect(mocks.prisma.listingReport.updateMany).not.toHaveBeenCalled();
    expect(mocks.createNotification).not.toHaveBeenCalled();
  });

  it("keeps reviewed reports in the active report list", () => {
    const report = {
      id: "cm00000000000000000000003",
      reason: "MISLEADING",
      description: null,
      status: "OPEN",
      resolutionNote: null,
      reviewedBy: null,
      listing: {
        id: "cm00000000000000000000001",
        title: "Room near college",
      },
      reporter: {
        name: "Test User",
        email: "test@example.com",
      },
      createdAt: "2026-12-15T00:00:00.000Z",
    };

    const reviewed = updateReportsAfterDecision(
      [report],
      report.id,
      "REVIEWED"
    );

    expect(reviewed).toHaveLength(1);
    expect(reviewed[0].status).toBe("REVIEWED");

    const resolved = updateReportsAfterDecision(
      reviewed,
      report.id,
      "RESOLVED"
    );

    expect(resolved).toHaveLength(0);
  });

  it("shows verification as pending after submission", () => {
    expect(
      getVerificationRequestViewState("UNVERIFIED", false)
    ).toBe("FORM");
    expect(
      getVerificationRequestViewState("UNVERIFIED", true)
    ).toBe("PENDING");
    expect(
      getVerificationRequestViewState("PENDING", false)
    ).toBe("PENDING");
  });

  it("filters notifications to the authenticated user", async () => {
    mocks.prisma.notification.findMany.mockResolvedValue([]);

    const response = await getNotifications();

    expect(response.status).toBe(200);
    expect(mocks.prisma.notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1" },
      })
    );
  });
});
