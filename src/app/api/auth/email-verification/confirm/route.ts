import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/tokens";

const verificationSchema = z.object({
  token: z.string().min(32),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const result = verificationSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Invalid verification link." },
        { status: 400 }
      );
    }

    const tokenHash = hashToken(result.data.token);

    await prisma.$transaction(async (tx) => {
      const token = await tx.emailVerificationToken.findUnique({
        where: { tokenHash },
      });

      if (
        !token ||
        token.usedAt ||
        token.expiresAt <= new Date()
      ) {
        throw new Error("Invalid verification token.");
      }

      const consumed =
        await tx.emailVerificationToken.updateMany({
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
        throw new Error("Verification token already used.");
      }

      await tx.user.update({
        where: { id: token.userId },
        data: {
          emailVerifiedAt: new Date(),
        },
      });
    });

    return NextResponse.json({
      message: "Email verified successfully.",
    });
  } catch (error) {
    console.error("Email verification confirm error:", error);

    return NextResponse.json(
      { message: "Unable to verify email." },
      { status: 400 }
    );
  }
}
