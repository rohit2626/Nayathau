import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/authz";
import { getTrustedIp } from "@/lib/trusted-ip";
import { hmacIdentifier } from "@/lib/tokens";
import {
  consumeRateLimit,
  RateLimitUnavailableError,
} from "@/lib/security-rate-limit";
import {
  createNotification,
  enqueueNotificationEmail,
} from "@/lib/notifications";
import { enquirySchema } from "@/lib/phase5-validation";

export async function GET(request: NextRequest) {
  const session = await requireSession();

  if (!session) {
    return NextResponse.json(
      { message: "Not authenticated." },
      { status: 401 }
    );
  }

  try {
    const scope = request.nextUrl.searchParams.get("scope");

    if (scope !== "sent" && scope !== "received") {
      return NextResponse.json(
        { message: "Invalid enquiry scope." },
        { status: 400 }
      );
    }

    const enquiries = await prisma.enquiry.findMany({
      where:
        scope === "sent"
          ? { senderId: session.userId }
          : { ownerId: session.userId },
      include:
        scope === "sent"
          ? {
              listing: {
                select: {
                  id: true,
                  title: true,
                  status: true,
                },
              },
              owner: {
                select: {
                  name: true,
                },
              },
            }
          : {
              listing: {
                select: {
                  id: true,
                  title: true,
                  status: true,
                },
              },
              sender: {
                select: {
                  name: true,
                  phone: true,
                  email: true,
                },
              },
            },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ enquiries });
  } catch (error) {
    console.error("Fetch enquiries error:", error);

    return NextResponse.json(
      { message: "Unable to fetch enquiries." },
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
    const result = enquirySchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Please provide valid enquiry details." },
        { status: 400 }
      );
    }

    const ip = getTrustedIp(request);
    const accountKey = hmacIdentifier(session.userId);
    const ipKey = hmacIdentifier(ip);

    const accountLimit = await consumeRateLimit({
      purpose: "ENQUIRY",
      scope: "ACCOUNT",
      key: accountKey,
      limit: 10,
      windowSeconds: 60 * 60,
    });

    const ipLimit = await consumeRateLimit({
      purpose: "ENQUIRY",
      scope: "IP",
      key: ipKey,
      limit: 30,
      windowSeconds: 60 * 60,
    });

    if (!accountLimit.allowed || !ipLimit.allowed) {
      const retryAfter = Math.max(
        accountLimit.retryAfterSeconds,
        ipLimit.retryAfterSeconds
      );

      return NextResponse.json(
        {
          message:
            "Too many enquiries. Please try again later.",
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
        title: true,
        status: true,
        ownerId: true,
        owner: {
          select: {
            email: true,
          },
        },
      },
    });

    if (!listing || listing.status !== "APPROVED") {
      return NextResponse.json(
        { message: "Listing is not available for enquiries." },
        { status: 404 }
      );
    }

    if (listing.ownerId === session.userId) {
      return NextResponse.json(
        { message: "You cannot enquire about your own listing." },
        { status: 400 }
      );
    }

    const sender = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        phone: true,
      },
    });

    if (
      (result.data.contactPreference === "PHONE" ||
        result.data.contactPreference === "WHATSAPP") &&
      !sender?.phone
    ) {
      return NextResponse.json(
        {
          message:
            "Add a phone number to your profile before using this contact preference.",
        },
        { status: 400 }
      );
    }

    const enquiry = await prisma.$transaction(async (tx) => {
      const created = await tx.enquiry.create({
        data: {
          listingId: listing.id,
          senderId: session.userId,
          ownerId: listing.ownerId,
          subject: result.data.subject,
          message: result.data.message,
          contactPreference:
            result.data.contactPreference,
        },
      });

      await createNotification(tx, {
        userId: listing.ownerId,
        type: "ENQUIRY_RECEIVED",
        title: "New enquiry received",
        message: `You have a new enquiry for ${listing.title}.`,
        link: `/enquiries/${created.id}`,
      });

      return created;
    });

    await enqueueNotificationEmail({
      userId: listing.ownerId,
      recipientEmail: listing.owner.email,
      title: "New enquiry received",
      message: `You have a new enquiry for ${listing.title}.`,
      link: `/enquiries/${enquiry.id}`,
    });

    return NextResponse.json(
      {
        message: "Enquiry sent successfully.",
        enquiry,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create enquiry error:", error);

    if (error instanceof RateLimitUnavailableError) {
      return NextResponse.json(
        { message: "Enquiry service is temporarily unavailable." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { message: "Unable to send enquiry." },
      { status: 503 }
    );
  }
}
