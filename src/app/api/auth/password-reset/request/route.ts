import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import {
  consumeRateLimit,
  RateLimitUnavailableError,
} from "@/lib/security-rate-limit";
import { getTrustedIp } from "@/lib/trusted-ip";
import {
  createRawToken,
  hashToken,
  hmacIdentifier,
} from "@/lib/tokens";
import {
  encryptEmailPayload,
  validateEmailOutboxEncryption,
} from "@/lib/email/encryption";

const resetRequestSchema = z.object({
  email: z.string().trim().email().transform((value) =>
    value.toLowerCase()
  ),
});

async function waitForMinimumResponse(startedAt: number) {
  const remaining = 800 - (Date.now() - startedAt);

  if (remaining > 0) {
    await new Promise((resolve) => setTimeout(resolve, remaining));
  }
}

export async function POST(request: Request) {
  const startedAt = Date.now();

  try {
    const body = await request.json().catch(() => null);
    const result = resetRequestSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Please enter a valid email." },
        { status: 400 }
      );
    }

    const ip = getTrustedIp(request);
    const accountKey = hmacIdentifier(result.data.email);
    const ipKey = hmacIdentifier(ip);

    const accountLimit = await consumeRateLimit({
      purpose: "PASSWORD_RESET_REQUEST",
      scope: "ACCOUNT",
      key: accountKey,
      limit: 5,
      windowSeconds: 60 * 60,
      cooldownSeconds: 60,
    });

    const ipLimit = await consumeRateLimit({
      purpose: "PASSWORD_RESET_REQUEST",
      scope: "IP",
      key: ipKey,
      limit: 30,
      windowSeconds: 60 * 60,
    });

    if (accountLimit.allowed && ipLimit.allowed) {
      validateEmailOutboxEncryption();

      const user = await prisma.user.findUnique({
        where: { email: result.data.email },
        select: { id: true, email: true },
      });

      if (user) {
        const rawToken = createRawToken();
        const tokenHash = hashToken(rawToken);
        const expiresAt = new Date(
          Date.now() + 15 * 60 * 1000
        );
        const encrypted = encryptEmailPayload({
          token: rawToken,
        });

        await prisma.$transaction(async (tx) => {
          await tx.passwordResetToken.deleteMany({
            where: {
              userId: user.id,
              usedAt: null,
            },
          });

          await tx.passwordResetToken.create({
            data: {
              userId: user.id,
              tokenHash,
              expiresAt,
            },
          });

          await tx.emailOutbox.create({
            data: {
              userId: user.id,
              template: "PASSWORD_RESET",
              recipientEmail: user.email,
              ...encrypted,
            },
          });
        });
      }
    }

    await waitForMinimumResponse(startedAt);

    return NextResponse.json(
      {
        message:
          "If an account exists, password reset instructions will be sent.",
      },
      { status: 202 }
    );
  } catch (error) {
    console.error("Password reset request error:", error);

    await waitForMinimumResponse(startedAt);

    if (error instanceof RateLimitUnavailableError) {
      return NextResponse.json(
        {
          message:
            "If an account exists, password reset instructions will be sent.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        message:
          "If an account exists, password reset instructions will be sent.",
      },
      { status: 503 }
    );
  }
}
