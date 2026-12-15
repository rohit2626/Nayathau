import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { hashPassword, passwordByteLength } from "@/lib/password";
import { hashToken } from "@/lib/tokens";

const activationSchema = z.object({
  token: z.string().min(32),
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(20).optional(),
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
    const result = activationSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Please provide valid activation details." },
        { status: 400 }
      );
    }

    const { token, name, phone, password } = result.data;
    const tokenHash = hashToken(token);
    const passwordHash = await hashPassword(password);

    const pending = await prisma.pendingRegistration.findUnique({
      where: { tokenHash },
    });

    if (
      !pending ||
      pending.usedAt ||
      pending.expiresAt <= new Date()
    ) {
      return NextResponse.json(
        { message: "Activation link is invalid or expired." },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      const consumed = await tx.pendingRegistration.updateMany({
        where: {
          id: pending.id,
          tokenHash,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: {
          usedAt: new Date(),
        },
      });

      if (consumed.count !== 1) {
        throw new Error("Activation token already used.");
      }

      await tx.user.create({
        data: {
          name,
          email: pending.email,
          phone: phone || null,
          passwordHash,
          emailVerifiedAt: new Date(),
        },
      });
    });

    return NextResponse.json(
      {
        message:
          "Account activated successfully. Please login.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Activation error:", error);

    return NextResponse.json(
      { message: "Unable to activate account." },
      { status: 500 }
    );
  }
}
