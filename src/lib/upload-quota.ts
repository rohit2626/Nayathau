import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/prisma";

export class UploadQuotaError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UploadQuotaError";
  }
}

export type UploadReservation = {
  id: string;
  storagePath: string;
};

export async function reserveUpload({
  ownerId,
  storagePath,
  publicUrl,
  contentType,
  sizeBytes,
  sha256,
}: {
  ownerId: string;
  storagePath: string;
  publicUrl: string;
  contentType: string;
  sizeBytes: number;
  sha256: string;
}) {
  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        SELECT pg_advisory_xact_lock(
          hashtextextended(${ownerId}, 0)
        )
      `;

      await tx.uploadedImage.updateMany({
        where: {
          ownerId,
          status: "PENDING",
          expiresAt: { lte: new Date() },
        },
        data: {
          status: "ORPHANED",
          expiresAt: new Date(),
        },
      });

      const attachedCount = await tx.uploadedImage.count({
        where: {
          ownerId,
          status: "ATTACHED",
        },
      });

      const pendingCount = await tx.uploadedImage.count({
        where: {
          ownerId,
          status: "PENDING",
        },
      });

      if (attachedCount >= 100) {
        throw new UploadQuotaError(
          "Active image limit reached."
        );
      }

      if (pendingCount >= 20) {
        throw new UploadQuotaError(
          "Pending upload limit reached."
        );
      }

      const reservation = await tx.uploadedImage.create({
        data: {
          ownerId,
          storagePath,
          publicUrl,
          contentType,
          sizeBytes,
          sha256,
          status: "PENDING",
          expiresAt: new Date(
            Date.now() + 24 * 60 * 60 * 1000
          ),
        },
      });

      return {
        id: reservation.id,
        storagePath,
      } satisfies UploadReservation;
    });
  } catch (error) {
    if (error instanceof UploadQuotaError) {
      throw error;
    }

    throw new Error("Unable to reserve upload.");
  }
}

export async function releaseUploadReservation(
  reservation: UploadReservation,
  ownerId: string
) {
  const result = await prisma.uploadedImage.deleteMany({
    where: {
      id: reservation.id,
      ownerId,
      status: "PENDING",
    },
  });

  if (result.count !== 1) {
    throw new Error("Unable to release upload reservation.");
  }
}

export function createOwnerStoragePath(
  ownerId: string,
  extension: string
) {
  return `listing-images/${ownerId}/${randomUUID()}.${extension}`;
}
