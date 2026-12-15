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

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  phone: z.string().trim().max(20).optional(),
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
    const result = registerSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Please provide valid registration details." },
        { status: 400 }
      );
    }

    const { name, email, phone } = result.data;
    const ip = getTrustedIp(request);
    const accountKey = hmacIdentifier(email);
    const ipKey = hmacIdentifier(ip);

    const accountLimit = await consumeRateLimit({
      purpose: "REGISTRATION",
      scope: "ACCOUNT",
      key: accountKey,
      limit: 3,
      windowSeconds: 60 * 60,
      cooldownSeconds: 60,
    });

    const ipLimit = await consumeRateLimit({
      purpose: "REGISTRATION",
      scope: "IP",
      key: ipKey,
      limit: 10,
      windowSeconds: 60 * 60,
      cooldownSeconds: 60,
    });

    if (!accountLimit.allowed || !ipLimit.allowed) {
      await waitForMinimumResponse(startedAt);

      return NextResponse.json(
        {
          message:
            "If this email can be registered, an activation link will be sent.",
        },
        { status: 202 }
      );
    }

    validateEmailOutboxEncryption();

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (!existingUser) {
      const rawToken = createRawToken();
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const resendAt = new Date(Date.now() + 60 * 1000);
      const encrypted = encryptEmailPayload({
        token: rawToken,
      });

      await prisma.$transaction(async (tx) => {
        const pending = await tx.pendingRegistration.upsert({
          where: { email },
          update: {
            name,
            phone: phone || null,
            tokenHash,
            expiresAt,
            resendAt,
            usedAt: null,
          },
          create: {
            email,
            name,
            phone: phone || null,
            tokenHash,
            expiresAt,
            resendAt,
          },
        });

        await tx.emailOutbox.create({
          data: {
            pendingRegistrationId: pending.id,
            template: "ACCOUNT_ACTIVATION",
            recipientEmail: email,
            ...encrypted,
          },
        });
      });
    }

    await waitForMinimumResponse(startedAt);

    return NextResponse.json(
      {
        message:
          "If this email can be registered, an activation link will be sent.",
      },
      { status: 202 }
    );
  } catch (error) {
    console.error("Registration error:", error);

    await waitForMinimumResponse(startedAt);

    if (error instanceof RateLimitUnavailableError) {
      return NextResponse.json(
        {
          message:
            "If this email can be registered, an activation link will be sent.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        message:
          "If this email can be registered, an activation link will be sent.",
      },
      { status: 503 }
    );
  }
}
