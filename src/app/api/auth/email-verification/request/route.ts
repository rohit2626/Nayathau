import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";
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

export async function POST(request: Request) {
  const session = await verifySession();

  if (!session) {
    return NextResponse.json(
      { message: "Not authenticated." },
      { status: 401 }
    );
  }

  try {
    const ip = getTrustedIp(request);
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        email: true,
        emailVerifiedAt: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { message: "User not found." },
        { status: 404 }
      );
    }

    const accountKey = hmacIdentifier(user.email);
    const ipKey = hmacIdentifier(ip);

    const accountLimit = await consumeRateLimit({
      purpose: "EMAIL_VERIFICATION_REQUEST",
      scope: "ACCOUNT",
      key: accountKey,
      limit: 3,
      windowSeconds: 60 * 60,
      cooldownSeconds: 60,
    });

    const ipLimit = await consumeRateLimit({
      purpose: "EMAIL_VERIFICATION_REQUEST",
      scope: "IP",
      key: ipKey,
      limit: 30,
      windowSeconds: 60 * 60,
    });

    if (
      !user.emailVerifiedAt &&
      accountLimit.allowed &&
      ipLimit.allowed
    ) {
      validateEmailOutboxEncryption();

      const rawToken = createRawToken();
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(
        Date.now() + 24 * 60 * 60 * 1000
      );
      const encrypted = encryptEmailPayload({
        token: rawToken,
      });

      await prisma.$transaction(async (tx) => {
        await tx.emailVerificationToken.deleteMany({
          where: {
            userId: user.id,
            usedAt: null,
          },
        });

        await tx.emailVerificationToken.create({
          data: {
            userId: user.id,
            tokenHash,
            expiresAt,
          },
        });

        await tx.emailOutbox.create({
          data: {
            userId: user.id,
            template: "EMAIL_VERIFICATION",
            recipientEmail: user.email,
            ...encrypted,
          },
        });
      });
    }

    return NextResponse.json({
      message:
        "If verification is needed, an email will be sent.",
    });
  } catch (error) {
    console.error("Email verification request error:", error);

    if (error instanceof RateLimitUnavailableError) {
      return NextResponse.json(
        { message: "Verification is temporarily unavailable." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { message: "Verification is temporarily unavailable." },
      { status: 503 }
    );
  }
}
