import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  passwordByteLength,
} from "@/lib/password";
import {
  hashToken,
  hmacIdentifier,
} from "@/lib/tokens";
import {
  consumeRateLimit,
  RateLimitUnavailableError,
} from "@/lib/security-rate-limit";
import {
  getTrustedIp,
  TrustedIpUnavailableError,
} from "@/lib/trusted-ip";

const resetConfirmSchema = z.object({
  token: z.string().min(32),
  password: z
    .string()
    .min(8)
    .refine(
      (password) => passwordByteLength(password) <= 72,
      "Password is too long."
    ),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const result = resetConfirmSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Please provide valid reset details." },
        { status: 400 }
      );
    }

    const ip = getTrustedIp(request);
    const ipKey = hmacIdentifier(ip);

    const ipLimit = await consumeRateLimit({
      purpose: "PASSWORD_RESET_REQUEST",
      scope: "IP",
      key: ipKey,
      limit: 30,
      windowSeconds: 60 * 60,
    });

    if (!ipLimit.allowed) {
      return NextResponse.json(
        { message: "Too many attempts. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(ipLimit.retryAfterSeconds),
          },
        }
      );
    }

    const tokenHash = hashToken(result.data.token);
    const token = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (
      !token ||
      token.usedAt ||
      token.expiresAt <= new Date()
    ) {
      return NextResponse.json(
        { message: "Unable to reset password." },
        { status: 400 }
      );
    }

    const accountKey = hmacIdentifier(token.userId);
    const accountLimit = await consumeRateLimit({
      purpose: "PASSWORD_RESET_REQUEST",
      scope: "ACCOUNT",
      key: accountKey,
      limit: 5,
      windowSeconds: 60 * 60,
      cooldownSeconds: 60,
    });

    if (!accountLimit.allowed) {
      return NextResponse.json(
        { message: "Too many attempts. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(accountLimit.retryAfterSeconds),
          },
        }
      );
    }

    const passwordHash = await hashPassword(
      result.data.password
    );

    await prisma.$transaction(async (tx) => {
      const consumed = await tx.passwordResetToken.updateMany({
        where: {
          id: token.id,
          tokenHash,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: {
          usedAt: new Date(),
        },
      });

      if (consumed.count !== 1) {
        throw new Error("Reset token already used.");
      }

      await tx.user.update({
        where: { id: token.userId },
        data: {
          passwordHash,
          sessionVersion: { increment: 1 },
        },
      });
    });

    return NextResponse.json({
      message:
        "Password reset successfully. Please login.",
    });
  } catch (error) {
    console.error("Password reset confirm error:", error);

    if (
      error instanceof RateLimitUnavailableError ||
      error instanceof TrustedIpUnavailableError
    ) {
      return NextResponse.json(
        { message: "Password reset is temporarily unavailable." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { message: "Unable to reset password." },
      { status: 400 }
    );
  }
}
