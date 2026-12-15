import { randomUUID } from "node:crypto";

import { prisma } from "@/lib/prisma";
import {
  deleteImageObject,
} from "@/lib/upload-storage";

const RETRY_DELAYS_SECONDS = [
  60,
  120,
  240,
  480,
  960,
  3600,
  21600,
  86400,
];

export async function processUploadCleanup() {
  const claimId = randomUUID();
  const claimExpiresAt = new Date(
    Date.now() + 10 * 60 * 1000
  );

  const claimed = await prisma.$queryRaw<
    Array<{ id: string }>
  >`
    UPDATE "UploadedImage"
    SET
      "status" = 'DELETING'::"UploadedImageStatus",
      "cleanupClaimId" = ${claimId},
      "cleanupClaimExpiresAt" = ${claimExpiresAt}
    WHERE "id" = (
      SELECT "id"
      FROM "UploadedImage"
      WHERE
        (
          "status" = 'PENDING'::"UploadedImageStatus"
          AND "expiresAt" <= now()
        )
        OR
        (
          "status" = 'ORPHANED'::"UploadedImageStatus"
          AND "expiresAt" <= now()
        )
        OR
        (
          "status" = 'DELETING'::"UploadedImageStatus"
          AND "cleanupClaimExpiresAt" <= now()
        )
      ORDER BY "expiresAt"
      LIMIT 1
      FOR UPDATE SKIP LOCKED
    )
    RETURNING "id"
  `;

  if (claimed.length === 0) {
    return 0;
  }

  const image = await prisma.uploadedImage.findFirst({
    where: {
      id: claimed[0].id,
      cleanupClaimId: claimId,
      status: "DELETING",
    },
  });

  if (!image) {
    return 0;
  }

  try {
    await deleteImageObject(image.storagePath);

    const deleted = await prisma.uploadedImage.deleteMany({
      where: {
        id: image.id,
        cleanupClaimId: claimId,
        status: "DELETING",
      },
    });

    return deleted.count === 1 ? 1 : 0;
  } catch (error) {
    const retryCount = image.retryCount + 1;

    if (retryCount >= 8) {
      await prisma.uploadedImage.updateMany({
        where: {
          id: image.id,
          cleanupClaimId: claimId,
          status: "DELETING",
        },
        data: {
          status: "FAILED",
          expiresAt: null,
          cleanupClaimId: null,
          cleanupClaimExpiresAt: null,
          retryCount,
          failedAt: new Date(),
          lastCleanupErrorCode:
            error instanceof Error
              ? error.name
              : "CLEANUP_FAILED",
        },
      });

      return 0;
    }

    const delay =
      RETRY_DELAYS_SECONDS[
        Math.min(retryCount - 1, RETRY_DELAYS_SECONDS.length - 1)
      ];

    await prisma.uploadedImage.updateMany({
      where: {
        id: image.id,
        cleanupClaimId: claimId,
        status: "DELETING",
      },
      data: {
        status: "ORPHANED",
        expiresAt: new Date(Date.now() + delay * 1000),
        cleanupClaimId: null,
        cleanupClaimExpiresAt: null,
        retryCount,
        lastCleanupErrorCode:
          error instanceof Error
            ? error.name
            : "CLEANUP_FAILED",
      },
    });

    return 0;
  }
}
