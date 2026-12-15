import { NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { deleteSession, verifySession } from "@/lib/auth";
import {
  comparePassword,
  passwordByteLength,
} from "@/lib/password";

const deletionSchema = z.object({
  password: z
    .string()
    .min(1)
    .refine(
      (password) => passwordByteLength(password) <= 72,
      "Password is too long."
    ),
});

class LastAdminError extends Error {}

export async function DELETE(request: Request) {
  const session = await verifySession();

  if (!session) {
    return NextResponse.json(
      { message: "Not authenticated." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const result = deletionSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { message: "Please provide your password." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        passwordHash: true,
        status: true,
        role: true,
      },
    });

    if (!user || user.status !== "ACTIVE") {
      return NextResponse.json(
        { message: "Unable to delete account." },
        { status: 401 }
      );
    }

    const matches = await comparePassword(
      result.data.password,
      user.passwordHash
    );

    if (!matches) {
      return NextResponse.json(
        { message: "Password is incorrect." },
        { status: 401 }
      );
    }

    await prisma.$transaction(async (tx) => {
      if (user.role === "ADMIN") {
        const activeAdminCount = await tx.user.count({
          where: {
            role: "ADMIN",
            status: "ACTIVE",
          },
        });

        if (activeAdminCount <= 1) {
          throw new LastAdminError();
        }
      }

      const listings = await tx.listing.findMany({
        where: { ownerId: session.userId },
        select: { id: true },
      });

      const listingIds = listings.map((listing) => listing.id);

      if (listingIds.length > 0) {
        await tx.uploadedImage.updateMany({
          where: {
            ownerId: session.userId,
            listingId: { in: listingIds },
            status: "ATTACHED",
          },
          data: {
            status: "ORPHANED",
            listingId: null,
            attachedAt: null,
            expiresAt: new Date(),
          },
        });

        await tx.listing.deleteMany({
          where: {
            id: { in: listingIds },
            ownerId: session.userId,
          },
        });
      }

      await tx.user.update({
        where: { id: session.userId },
        data: {
          status: "DELETION_PENDING",
          deletionRequestedAt: new Date(),
          sessionVersion: { increment: 1 },
        },
      });
    }, {
      isolationLevel: "Serializable",
    });

    await deleteSession();

    return NextResponse.json({
      message: "Account deletion requested.",
    });
  } catch (error) {
    if (error instanceof LastAdminError) {
      return NextResponse.json(
        { message: "The last active admin cannot delete their account." },
        { status: 409 }
      );
    }

    console.error("Account deletion error:", error);

    return NextResponse.json(
      { message: "Unable to delete account." },
      { status: 503 }
    );
  }
}
