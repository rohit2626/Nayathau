import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { createSession, verifySession } from "@/lib/auth";
import {
  comparePassword,
  hashPassword,
  passwordByteLength,
} from "@/lib/password";

const changePasswordSchema = z.object({
  currentPassword: z
    .string()
    .min(1)
    .refine(
      (password) => passwordByteLength(password) <= 72,
      "Password is too long."
    ),
  newPassword: z
    .string()
    .min(8)
    .refine(
      (password) => passwordByteLength(password) <= 72,
      "Password is too long."
    ),
});

export async function POST(request: Request) {
  const session = await verifySession();

  if (!session) {
    return NextResponse.json(
      { message: "Not authenticated." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const result = changePasswordSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Please provide valid passwords." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        passwordHash: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { message: "Unable to change password." },
        { status: 401 }
      );
    }

    const matches = await comparePassword(
      result.data.currentPassword,
      user.passwordHash
    );

    if (!matches) {
      return NextResponse.json(
        { message: "Current password is incorrect." },
        { status: 401 }
      );
    }

    if (
      result.data.currentPassword === result.data.newPassword
    ) {
      return NextResponse.json(
        { message: "New password must be different." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(
      result.data.newPassword
    );

    await prisma.user.update({
      where: { id: session.userId },
      data: {
        passwordHash,
        sessionVersion: { increment: 1 },
      },
    });

    await createSession(session.userId);

    return NextResponse.json({
      message: "Password changed successfully.",
    });
  } catch (error) {
    console.error("Password change error:", error);

    return NextResponse.json(
      { message: "Unable to change password." },
      { status: 503 }
    );
  }
}
