import { NextResponse } from "next/server";
import { z } from "zod";

import {
  consumeRateLimit,
  RateLimitUnavailableError,
} from "@/lib/security-rate-limit";
import { getTrustedIp } from "@/lib/trusted-ip";
import { hmacIdentifier } from "@/lib/tokens";
import {
  issueLoginChallenge,
  LoginChallengeError,
} from "@/lib/login-challenge";

const challengeSchema = z.object({
  email: z.string().trim().email().transform((value) =>
    value.toLowerCase()
  ),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const result = challengeSchema.safeParse(body);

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
      purpose: "LOGIN_CHALLENGE",
      scope: "ACCOUNT",
      key: accountKey,
      limit: 3,
      windowSeconds: 15 * 60,
    });

    if (!accountLimit.allowed) {
      return NextResponse.json(
        { message: "Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(
              accountLimit.retryAfterSeconds
            ),
          },
        }
      );
    }

    const ipLimit = await consumeRateLimit({
      purpose: "LOGIN_CHALLENGE",
      scope: "IP",
      key: ipKey,
      limit: 30,
      windowSeconds: 15 * 60,
    });

    if (!ipLimit.allowed) {
      return NextResponse.json(
        { message: "Please try again later." },
        {
          status: 429,
          headers: {
            "Retry-After": String(ipLimit.retryAfterSeconds),
          },
        }
      );
    }

    const challenge = await issueLoginChallenge(
      accountKey,
      ipKey
    );

    return NextResponse.json({ challenge });
  } catch (error) {
    console.error("Login challenge error:", error);

    if (
      error instanceof RateLimitUnavailableError ||
      error instanceof LoginChallengeError
    ) {
      return NextResponse.json(
        { message: "Login challenge is temporarily unavailable." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { message: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
