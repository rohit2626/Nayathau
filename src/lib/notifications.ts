import type { Prisma } from "@/generated/prisma/client";
import type { NotificationType } from "@/generated/prisma/enums";

import { enqueueEmail } from "@/lib/email-outbox";

export async function createNotification(
  tx: Prisma.TransactionClient,
  {
    userId,
    type,
    title,
    message,
    link,
  }: {
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    link?: string;
  }
) {
  return tx.notification.create({
    data: {
      userId,
      type,
      title,
      message,
      link,
    },
  });
}

export async function enqueueNotificationEmail({
  userId,
  recipientEmail,
  title,
  message,
  link,
}: {
  userId: string;
  recipientEmail: string;
  title: string;
  message: string;
  link?: string;
}) {
  try {
    await enqueueEmail({
      userId,
      template: "NOTIFICATION",
      recipientEmail,
      payload: {
        title,
        message,
        link,
      },
    });
  } catch (error) {
    console.error("Optional notification email error:", error);
  }
}
