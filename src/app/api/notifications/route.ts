import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/authz";
import { notificationReadSchema } from "@/lib/phase5-validation";

export async function GET() {
  const session = await requireSession();

  if (!session) {
    return NextResponse.json(
      { message: "Not authenticated." },
      { status: 401 }
    );
  }

  try {
    const notifications = await prisma.notification.findMany({
      where: {
        userId: session.userId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ notifications });
  } catch (error) {
    console.error("Fetch notifications error:", error);

    return NextResponse.json(
      { message: "Unable to fetch notifications." },
      { status: 503 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const session = await requireSession();

  if (!session) {
    return NextResponse.json(
      { message: "Not authenticated." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const result = notificationReadSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Invalid notification update." },
        { status: 400 }
      );
    }

    if (result.data.markAll) {
      await prisma.notification.updateMany({
        where: {
          userId: session.userId,
          readAt: null,
        },
        data: {
          readAt: new Date(),
        },
      });
    } else if (result.data.notificationId) {
      await prisma.notification.updateMany({
        where: {
          id: result.data.notificationId,
          userId: session.userId,
          readAt: null,
        },
        data: {
          readAt: new Date(),
        },
      });
    }

    return NextResponse.json({
      message: "Notification updated.",
    });
  } catch (error) {
    console.error("Update notification error:", error);

    return NextResponse.json(
      { message: "Unable to update notification." },
      { status: 503 }
    );
  }
}
