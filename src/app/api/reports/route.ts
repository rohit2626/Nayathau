import { NextRequest, NextResponse } from "next/server";

import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/authz";
import { getTrustedIp } from "@/lib/trusted-ip";
import { hmacIdentifier } from "@/lib/tokens";
import {
  consumeRateLimit,
  RateLimitUnavailableError,
} from "@/lib/security-rate-limit";
import { reportSchema } from "@/lib/phase5-validation";

export async function GET() {
  const session = await requireSession();

  if (!session) {
    return NextResponse.json(
      { message: "Not authenticated." },
      { status: 401 }
    );
  }

  try {
    const reports = await prisma.listingReport.findMany({
      where: { reporterId: session.userId },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            status: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ reports });
  } catch (error) {
    console.error("Fetch reports error:", error);

    return NextResponse.json(
      { message: "Unable to fetch reports." },
      { status: 503 }
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await requireSession();

  if (!session) {
    return NextResponse.json(
      { message: "Not authenticated." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const result = reportSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Please provide valid report details." },
        { status: 400 }
      );
    }

    const ip = getTrustedIp(request);
    const accountKey = hmacIdentifier(session.userId);
    const ipKey = hmacIdentifier(ip);

    const accountLimit = await consumeRateLimit({
      purpose: "LISTING_REPORT",
      scope: "ACCOUNT",
      key: accountKey,
      limit: 5,
      windowSeconds: 24 * 60 * 60,
    });

    const ipLimit = await consumeRateLimit({
      purpose: "LISTING_REPORT",
      scope: "IP",
      key: ipKey,
      limit: 20,
      windowSeconds: 24 * 60 * 60,
    });

    if (!accountLimit.allowed || !ipLimit.allowed) {
      const retryAfter = Math.max(
        accountLimit.retryAfterSeconds,
        ipLimit.retryAfterSeconds
      );

      return NextResponse.json(
        { message: "Too many reports. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfter),
          },
        }
      );
    }

    const listing = await prisma.listing.findUnique({
      where: { id: result.data.listingId },
      select: {
        id: true,
        ownerId: true,
        status: true,
      },
    });

    if (!listing || listing.status !== "APPROVED") {
      return NextResponse.json(
        { message: "Listing is not available for reporting." },
        { status: 404 }
      );
    }

    if (listing.ownerId === session.userId) {
      return NextResponse.json(
        { message: "You cannot report your own listing." },
        { status: 400 }
      );
    }

    const activeReport = await prisma.listingReport.findFirst({
      where: {
        listingId: listing.id,
        reporterId: session.userId,
        status: {
          in: ["OPEN", "REVIEWED"],
        },
      },
      select: { id: true },
    });

    if (activeReport) {
      return NextResponse.json(
        { message: "You already reported this listing." },
        { status: 409 }
      );
    }

    try {
      const report = await prisma.listingReport.create({
        data: {
          listingId: listing.id,
          reporterId: session.userId,
          reason: result.data.reason,
          description: result.data.description || null,
        },
      });

      return NextResponse.json(
        {
          message: "Report submitted successfully.",
          report,
        },
        { status: 201 }
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return NextResponse.json(
          { message: "You already reported this listing." },
          { status: 409 }
        );
      }

      throw error;
    }
  } catch (error) {
    console.error("Create report error:", error);

    if (error instanceof RateLimitUnavailableError) {
      return NextResponse.json(
        { message: "Report service is temporarily unavailable." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { message: "Unable to submit report." },
      { status: 503 }
    );
  }
}
