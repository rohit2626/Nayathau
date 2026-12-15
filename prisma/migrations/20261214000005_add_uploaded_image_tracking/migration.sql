CREATE TYPE "UploadedImageStatus" AS ENUM (
    'PENDING',
    'ATTACHED',
    'ORPHANED',
    'DELETING',
    'FAILED'
);

CREATE TABLE "UploadedImage" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "listingId" TEXT,
    "storagePath" TEXT NOT NULL,
    "publicUrl" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "status" "UploadedImageStatus" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3),
    "attachedAt" TIMESTAMP(3),
    "cleanupClaimId" TEXT,
    "cleanupClaimExpiresAt" TIMESTAMP(3),
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "failedAt" TIMESTAMP(3),
    "lastCleanupErrorCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UploadedImage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UploadedImage_storagePath_key"
ON "UploadedImage"("storagePath");

CREATE UNIQUE INDEX "UploadedImage_publicUrl_key"
ON "UploadedImage"("publicUrl");

CREATE INDEX "UploadedImage_ownerId_status_idx"
ON "UploadedImage"("ownerId", "status");

CREATE INDEX "UploadedImage_status_expiresAt_idx"
ON "UploadedImage"("status", "expiresAt");

CREATE INDEX "UploadedImage_listingId_idx"
ON "UploadedImage"("listingId");

ALTER TABLE "UploadedImage"
ADD CONSTRAINT "UploadedImage_ownerId_fkey"
FOREIGN KEY ("ownerId") REFERENCES "User"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "UploadedImage"
ADD CONSTRAINT "UploadedImage_listingId_fkey"
FOREIGN KEY ("listingId") REFERENCES "Listing"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "UploadedImage"
ADD CONSTRAINT "UploadedImage_status_fields_check"
CHECK (
    (
        "status" = 'PENDING'
        AND "listingId" IS NULL
        AND "attachedAt" IS NULL
        AND "expiresAt" IS NOT NULL
        AND "cleanupClaimId" IS NULL
        AND "cleanupClaimExpiresAt" IS NULL
        AND "failedAt" IS NULL
    )
    OR
    (
        "status" = 'ATTACHED'
        AND "listingId" IS NOT NULL
        AND "attachedAt" IS NOT NULL
        AND "expiresAt" IS NULL
        AND "cleanupClaimId" IS NULL
        AND "cleanupClaimExpiresAt" IS NULL
        AND "failedAt" IS NULL
    )
    OR
    (
        "status" = 'ORPHANED'
        AND "listingId" IS NULL
        AND "attachedAt" IS NULL
        AND "expiresAt" IS NOT NULL
        AND "cleanupClaimId" IS NULL
        AND "cleanupClaimExpiresAt" IS NULL
        AND "failedAt" IS NULL
    )
    OR
    (
        "status" = 'DELETING'
        AND "listingId" IS NULL
        AND "attachedAt" IS NULL
        AND "expiresAt" IS NOT NULL
        AND "cleanupClaimId" IS NOT NULL
        AND "cleanupClaimExpiresAt" IS NOT NULL
        AND "failedAt" IS NULL
    )
    OR
    (
        "status" = 'FAILED'
        AND "listingId" IS NULL
        AND "attachedAt" IS NULL
        AND "expiresAt" IS NULL
        AND "cleanupClaimId" IS NULL
        AND "cleanupClaimExpiresAt" IS NULL
        AND "failedAt" IS NOT NULL
        AND "retryCount" >= 8
        AND "lastCleanupErrorCode" IS NOT NULL
    )
);

ALTER TABLE "UploadedImage"
ADD CONSTRAINT "UploadedImage_size_check"
CHECK ("sizeBytes" > 0);

ALTER TABLE "UploadedImage"
ADD CONSTRAINT "UploadedImage_sha256_check"
CHECK ("sha256" ~ '^[0-9a-f]{64}$');

ALTER TABLE "UploadedImage"
ADD CONSTRAINT "UploadedImage_content_type_check"
CHECK (
    "contentType" IN ('image/jpeg', 'image/png', 'image/webp')
);

ALTER TABLE "UploadedImage"
ADD CONSTRAINT "UploadedImage_retry_count_check"
CHECK ("retryCount" >= 0);

ALTER TABLE "UploadedImage"
ADD CONSTRAINT "UploadedImage_expiry_check"
CHECK ("expiresAt" IS NULL OR "expiresAt" >= "createdAt");

ALTER TABLE "UploadedImage"
ADD CONSTRAINT "UploadedImage_attached_at_check"
CHECK ("attachedAt" IS NULL OR "attachedAt" >= "createdAt");

ALTER TABLE "UploadedImage"
ADD CONSTRAINT "UploadedImage_cleanup_claim_check"
CHECK (
    "cleanupClaimExpiresAt" IS NULL
    OR "cleanupClaimExpiresAt" >= "createdAt"
);

ALTER TABLE "UploadedImage"
ADD CONSTRAINT "UploadedImage_failed_at_check"
CHECK ("failedAt" IS NULL OR "failedAt" >= "createdAt");
