import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/prisma";
import { ResendProvider } from "@/lib/email/resend-provider";
import {
  decryptEmailPayload,
  encryptEmailPayload,
} from "@/lib/email/encryption";
import type { EmailTemplate } from "@/generated/prisma/enums";

export async function enqueueEmail({
  userId,
  pendingRegistrationId,
  template,
  recipientEmail,
  payload,
}: {
  userId?: string;
  pendingRegistrationId?: string;
  template: EmailTemplate;
  recipientEmail: string;
  payload: object;
}) {
  const encrypted = encryptEmailPayload(payload);

  return prisma.emailOutbox.create({
    data: {
      userId,
      pendingRegistrationId,
      template,
      recipientEmail,
      ...encrypted,
    },
  });
}

export async function processEmailOutbox() {
  const claimId = randomUUID();
  const claimExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

  const claimed = await prisma.$queryRaw<
    Array<{ id: string }>
  >`
    UPDATE "EmailOutbox"
    SET
      "status" = 'SENDING'::"EmailOutboxStatus",
      "claimId" = ${claimId},
      "claimExpiresAt" = ${claimExpiresAt}
    WHERE "id" = (
      SELECT "id"
      FROM "EmailOutbox"
      WHERE
        "status" IN (
          'PENDING'::"EmailOutboxStatus",
          'FAILED'::"EmailOutboxStatus"
        )
        AND "nextAttemptAt" <= now()
        AND (
          "claimId" IS NULL
          OR "claimExpiresAt" <= now()
        )
      ORDER BY "nextAttemptAt"
      LIMIT 1
      FOR UPDATE SKIP LOCKED
    )
    RETURNING "id"
  `;

  if (claimed.length === 0) {
    return 0;
  }

  const row = await prisma.emailOutbox.findFirst({
    where: {
      status: "SENDING",
      id: claimed[0].id,
      claimId,
    },
  });

  if (!row) {
    return 0;
  }

  try {
    const provider = new ResendProvider();
    const payload = decryptEmailPayload({
      payloadKeyId: row.payloadKeyId ?? "",
      payloadCiphertext: row.payloadCiphertext ?? "",
      payloadIv: row.payloadIv ?? "",
      payloadTag: row.payloadTag ?? "",
    }) as Record<string, unknown>;

    const {
      createAccountActivationEmail,
      createEmailVerificationEmail,
      createPasswordResetEmail,
      createNotificationEmail,
    } = await import("@/lib/email");

    if (typeof payload.token !== "string") {
      throw new Error("Unsupported email payload.");
    }

    let email;

    if (row.template === "ACCOUNT_ACTIVATION") {
      email = createAccountActivationEmail(
        row.recipientEmail,
        payload.token
      );
    } else if (row.template === "PASSWORD_RESET") {
      email = createPasswordResetEmail(
        row.recipientEmail,
        payload.token
      );
    } else if (row.template === "EMAIL_VERIFICATION") {
      email = createEmailVerificationEmail(
        row.recipientEmail,
        payload.token
      );
    } else if (row.template === "NOTIFICATION") {
      if (
        typeof payload.title !== "string" ||
        typeof payload.message !== "string"
      ) {
        throw new Error("Invalid notification payload.");
      }

      email = createNotificationEmail(
        row.recipientEmail,
        {
          title: payload.title,
          message: payload.message,
          link:
            typeof payload.link === "string"
              ? payload.link
              : undefined,
        }
      );
    } else {
      throw new Error("Unsupported email template.");
    }

    await provider.send({
      ...email,
      idempotencyKey: row.id,
    });

    await prisma.emailOutbox.updateMany({
      where: {
        id: row.id,
        claimId,
        status: "SENDING",
      },
      data: {
        status: "SENT",
        sentAt: new Date(),
        payloadClearedAt: new Date(),
        payloadKeyId: null,
        payloadCiphertext: null,
        payloadIv: null,
        payloadTag: null,
        claimId: null,
        claimExpiresAt: null,
      },
    });

    return 1;
  } catch (error) {
    const attempts = row.attempts + 1;
    const retryDelaySeconds = Math.min(
      24 * 60 * 60,
      60 * 2 ** Math.min(attempts - 1, 7)
    );

    await prisma.emailOutbox.updateMany({
      where: {
        id: row.id,
        claimId,
        status: "SENDING",
      },
      data: {
        status: "FAILED",
        attempts,
        nextAttemptAt: new Date(
          Date.now() + retryDelaySeconds * 1000
        ),
        claimId: null,
        claimExpiresAt: null,
        lastErrorCode:
          error instanceof Error
            ? error.name
            : "EMAIL_DELIVERY_FAILED",
      },
    });

    return 0;
  }
}
