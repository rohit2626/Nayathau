import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import {
  consumeRateLimit,
  recordAccountFailure,
  releaseAccountInflight,
  reserveAccountAttempt,
  resetAccountLimit,
  RateLimitUnavailableError,
} from "@/lib/security-rate-limit";
import { hmacIdentifier } from "@/lib/tokens";
import {
  comparePasswordWithReservation,
} from "@/lib/bcrypt-worker";
import {
  BcryptReservationUnavailableError,
} from "@/lib/bcrypt-reservation";
import {
  consumeLoginChallenge,
  issueLoginChallenge,
  LoginChallengeError,
} from "@/lib/login-challenge";
import {
  DUMMY_BCRYPT_HASH,
  passwordByteLength,
} from "@/lib/password";
import {
  getTrustedIp,
  TrustedIpUnavailableError,
} from "@/lib/trusted-ip";

const loginSchema = z.object({
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(1)
    .refine(
      (password) => passwordByteLength(password) <= 72,
      "Password is too long."
    ),
  challengeId: z.string().optional(),
  challengeSolution: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const result = loginSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Please enter a valid email and password." },
        { status: 400 }
      );
    }

    const { email, password } = result.data;
    const ip = getTrustedIp(request);
    const accountKey = hmacIdentifier(email);
    const ipKey = hmacIdentifier(ip);

    const ipLimit = await consumeRateLimit({
      purpose: "LOGIN",
      scope: "IP",
      key: ipKey,
      limit: 30,
      windowSeconds: 15 * 60,
    });

    if (!ipLimit.allowed) {
      return NextResponse.json(
        { message: "Too many login attempts. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(ipLimit.retryAfterSeconds),
          },
        }
      );
    }

    const globalLimit = await consumeRateLimit({
      purpose: "LOGIN",
      scope: "GLOBAL",
      key: "global",
      limit: 120,
      windowSeconds: 60,
    });

    if (!globalLimit.allowed) {
      return NextResponse.json(
        { message: "Too many login attempts. Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(globalLimit.retryAfterSeconds),
          },
        }
      );
    }

    const accountReservation = await reserveAccountAttempt(accountKey);

    if (!accountReservation.allowed) {
      if (
        !result.data.challengeId ||
        !result.data.challengeSolution
      ) {
        const challengeAccountLimit = await consumeRateLimit({
          purpose: "LOGIN_CHALLENGE",
          scope: "ACCOUNT",
          key: accountKey,
          limit: 3,
          windowSeconds: 15 * 60,
        });

        if (!challengeAccountLimit.allowed) {
          return NextResponse.json(
            { message: "Please try again later." },
            {
              status: 429,
              headers: {
                "Retry-After": String(
                  challengeAccountLimit.retryAfterSeconds
                ),
              },
            }
          );
        }

        const challengeIpLimit = await consumeRateLimit({
          purpose: "LOGIN_CHALLENGE",
          scope: "IP",
          key: ipKey,
          limit: 30,
          windowSeconds: 15 * 60,
        });

        if (!challengeIpLimit.allowed) {
          return NextResponse.json(
            { message: "Please try again later." },
            {
              status: 429,
              headers: {
                "Retry-After": String(
                  challengeIpLimit.retryAfterSeconds
                ),
              },
            }
          );
        }

        const challenge = await issueLoginChallenge(
          accountKey,
          ipKey
        );

        return NextResponse.json(
          {
            message:
              "Additional verification is required.",
            challenge,
          },
          {
            status: 429,
            headers: {
              "Retry-After": String(
                accountReservation.retryAfterSeconds
              ),
            },
          }
        );
      }

      try {
        await consumeLoginChallenge({
          challengeId: result.data.challengeId,
          accountKey,
          ipKey,
          solution: result.data.challengeSolution,
        });
      } catch (error) {
        if (error instanceof LoginChallengeError) {
          return NextResponse.json(
            {
              message:
                "Additional verification is required.",
            },
            { status: 429 }
          );
        }

        throw error;
      }
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    let passwordMatches = false;

    try {
      passwordMatches = await comparePasswordWithReservation(
        password,
        user?.passwordHash ?? DUMMY_BCRYPT_HASH,
        accountKey
      );
    } catch (error) {
      await releaseAccountInflight(
        accountKey,
        accountReservation.generation
      );
      throw error;
    }

    if (
      !user ||
      user.status !== "ACTIVE" ||
      !passwordMatches
    ) {
      await recordAccountFailure(
        accountKey,
        accountReservation.generation
      );

      return NextResponse.json(
        { message: "Invalid email or password." },
        { status: 401 }
      );
    }

    await resetAccountLimit(
      accountKey,
      accountReservation.generation
    );

    await createSession(user.id);

    return NextResponse.json({
      message: "Login successful.",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    if (
      error instanceof RateLimitUnavailableError ||
      error instanceof BcryptReservationUnavailableError ||
      error instanceof TrustedIpUnavailableError
    ) {
      return NextResponse.json(
        { message: "Login is temporarily unavailable." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { message: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
