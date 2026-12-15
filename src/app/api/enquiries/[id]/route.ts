import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/authz";
import {
  createNotification,
  enqueueNotificationEmail,
} from "@/lib/notifications";
import { enquiryStatusSchema } from "@/lib/phase5-validation";

type Props = {
  params: Promise<{ id: string }>;
};

export async function GET(
  request: NextRequest,
  { params }: Props
) {
  const session = await requireSession();

  if (!session) {
    return NextResponse.json(
      { message: "Not authenticated." },
      { status: 401 }
    );
  }

  try {
    const { id } = await params;
    const enquiry = await prisma.enquiry.findUnique({
      where: { id },
      include: {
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
        owner: {
          select: {
            name: true,
          },
        },
      },
    });

    if (
      !enquiry ||
      (enquiry.senderId !== session.userId &&
        enquiry.ownerId !== session.userId)
    ) {
      return NextResponse.json(
        { message: "Enquiry not found." },
        { status: 404 }
      );
    }

    const isOwner = enquiry.ownerId === session.userId;

    if (isOwner && enquiry.status === "NEW") {
      await prisma.enquiry.update({
        where: { id },
        data: {
          status: "READ",
        },
      });
      enquiry.status = "READ";
    }

    return NextResponse.json({
      enquiry,
      isOwner,
      isSender: enquiry.senderId === session.userId,
    });
  } catch (error) {
    console.error("Fetch enquiry error:", error);

    return NextResponse.json(
      { message: "Unable to fetch enquiry." },
      { status: 503 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: Props
) {
  const session = await requireSession();

  if (!session) {
    return NextResponse.json(
      { message: "Not authenticated." },
      { status: 401 }
    );
  }

  try {
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const result = enquiryStatusSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Invalid enquiry status update." },
        { status: 400 }
      );
    }

    const enquiry = await prisma.enquiry.findUnique({
      where: { id },
      include: {
        listing: {
          select: {
            title: true,
          },
        },
        sender: {
          select: {
            email: true,
          },
        },
      },
    });

    if (!enquiry || enquiry.ownerId !== session.userId) {
      return NextResponse.json(
        { message: "Enquiry not found." },
        { status: 404 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const changed = await tx.enquiry.update({
        where: { id },
        data: {
          status: result.data.status,
          ownerResponse:
            result.data.ownerResponse || null,
          repliedAt:
            result.data.status === "REPLIED"
              ? new Date()
              : undefined,
        },
      });

      const isReply = result.data.status === "REPLIED";

      await createNotification(tx, {
        userId: enquiry.senderId,
        type: isReply
          ? "ENQUIRY_REPLIED"
          : "ENQUIRY_STATUS_CHANGED",
        title: isReply
          ? "Listing owner replied"
          : "Enquiry status updated",
        message: isReply
          ? `The owner replied to your enquiry for ${enquiry.listing.title}.`
          : `Your enquiry for ${enquiry.listing.title} is now ${result.data.status.toLowerCase()}.`,
        link: `/enquiries/${id}`,
      });

      return changed;
    });

    await enqueueNotificationEmail({
      userId: enquiry.senderId,
      recipientEmail: enquiry.sender.email,
      title:
        result.data.status === "REPLIED"
          ? "Listing owner replied"
          : "Enquiry status updated",
      message:
        result.data.status === "REPLIED"
          ? `The owner replied to your enquiry for ${enquiry.listing.title}.`
          : `Your enquiry for ${enquiry.listing.title} is now ${result.data.status.toLowerCase()}.`,
      link: `/enquiries/${id}`,
    });

    return NextResponse.json({
      message: "Enquiry updated.",
      enquiry: updated,
    });
  } catch (error) {
    console.error("Update enquiry error:", error);

    return NextResponse.json(
      { message: "Unable to update enquiry." },
      { status: 503 }
    );
  }
}
