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
import { verificationRequestSchema } from "@/lib/phase5-validation";

export async function GET() {
  const session = await requireSession();

  if (!session) {
    return NextResponse.json(
      { message: "Not authenticated." },
      { status: 401 }
    );
  }

  try {
    const requests = await prisma.listingVerificationRequest.findMany({
      where: { requesterId: session.userId },
      include: {
        listing: {
          select: {
            id: true,
            title: true,
            status: true,
            verificationStatus: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ requests });
  } catch (error) {
    console.error("Fetch verification requests error:", error);

    return NextResponse.json(
      { message: "Unable to fetch verification requests." },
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
    const result = verificationRequestSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Please provide valid verification details." },
        { status: 400 }
      );
    }

    const ip = getTrustedIp(request);
    const accountKey = hmacIdentifier(session.userId);
    const ipKey = hmacIdentifier(ip);

    const accountLimit = await consumeRateLimit({
      purpose: "VERIFICATION_REQUEST",
      scope: "ACCOUNT",
      key: accountKey,
      limit: 3,
      windowSeconds: 24 * 60 * 60,
    });

    const ipLimit = await consumeRateLimit({
      purpose: "VERIFICATION_REQUEST",
      scope: "IP",
      key: ipKey,
      limit: 10,
      windowSeconds: 24 * 60 * 60,
    });

    if (!accountLimit.allowed || !ipLimit.allowed) {
      const retryAfter = Math.max(
        accountLimit.retryAfterSeconds,
        ipLimit.retryAfterSeconds
      );

      return NextResponse.json(
        {
          message:
            "Too many verification requests. Please try again later.",
        },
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
        verificationStatus: true,
      },
    });

    if (
      !listing ||
      listing.ownerId !== session.userId ||
      listing.status !== "APPROVED"
    ) {
      return NextResponse.json(
        { message: "Listing is not eligible for verification." },
        { status: 404 }
      );
    }

    if (
      listing.verificationStatus === "PENDING" ||
      listing.verificationStatus === "VERIFIED"
    ) {
      return NextResponse.json(
        {
          message:
            "This listing already has an active verification request or is verified.",
        },
        { status: 409 }
      );
    }

    try {
      const verificationRequest =
        await prisma.$transaction(async (tx) => {
          const created =
            await tx.listingVerificationRequest.create({
              data: {
                listingId: listing.id,
                requesterId: session.userId,
                requestMessage:
                  result.data.requestMessage || null,
              },
            });

          await tx.listing.update({
            where: { id: listing.id },
            data: {
              verificationStatus: "PENDING",
            },
          });

          return created;
        });

      return NextResponse.json(
        {
          message:
            "Verification request submitted successfully.",
          request: verificationRequest,
        },
        { status: 201 }
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return NextResponse.json(
          {
            message:
              "This listing already has a pending verification request.",
          },
          { status: 409 }
        );
      }

      throw error;
    }
  } catch (error) {
    console.error("Create verification request error:", error);

    if (error instanceof RateLimitUnavailableError) {
      return NextResponse.json(
        {
          message:
            "Verification service is temporarily unavailable.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { message: "Unable to submit verification request." },
      { status: 503 }
    );
  }
}
