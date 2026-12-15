import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  passwordByteLength,
} from "@/lib/password";
import { hashToken } from "@/lib/tokens";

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

    const tokenHash = hashToken(result.data.token);
    const passwordHash = await hashPassword(
      result.data.password
    );

    await prisma.$transaction(async (tx) => {
      const token = await tx.passwordResetToken.findUnique({
        where: { tokenHash },
      });

      if (
        !token ||
        token.usedAt ||
        token.expiresAt <= new Date()
      ) {
        throw new Error("Invalid reset token.");
      }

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

    return NextResponse.json(
      { message: "Unable to reset password." },
      { status: 400 }
    );
  }
}
