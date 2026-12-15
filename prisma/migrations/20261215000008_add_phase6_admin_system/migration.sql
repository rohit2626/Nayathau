ALTER TYPE "UserStatus" ADD VALUE IF NOT EXISTS 'SUSPENDED';

CREATE TYPE "AdminAction" AS ENUM (
    'USER_SUSPENDED',
    'USER_REACTIVATED',
    'LISTING_APPROVED',
    'LISTING_REJECTED',
    'LISTING_BULK_APPROVED',
    'LISTING_BULK_REJECTED',
    'REPORT_REVIEWED',
    'REPORT_RESOLVED',
    'REPORT_DISMISSED',
    'VERIFICATION_APPROVED',
    'VERIFICATION_REJECTED'
);

ALTER TABLE "Listing"
ADD COLUMN "rejectionReason" TEXT;

CREATE TABLE "ListingStatusHistory" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "fromStatus" "ListingStatus" NOT NULL,
    "toStatus" "ListingStatus" NOT NULL,
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ListingStatusHistory_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ListingStatusHistory_listingId_createdAt_idx"
ON "ListingStatusHistory"("listingId", "createdAt");

CREATE INDEX "ListingStatusHistory_actorId_idx"
ON "ListingStatusHistory"("actorId");

ALTER TABLE "ListingStatusHistory"
ADD CONSTRAINT "ListingStatusHistory_listingId_fkey"
FOREIGN KEY ("listingId") REFERENCES "Listing"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ListingStatusHistory"
ADD CONSTRAINT "ListingStatusHistory_actorId_fkey"
FOREIGN KEY ("actorId") REFERENCES "User"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "AdminAuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" "AdminAction" NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminAuditLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AdminAuditLog_actorId_createdAt_idx"
ON "AdminAuditLog"("actorId", "createdAt");

CREATE INDEX "AdminAuditLog_action_createdAt_idx"
ON "AdminAuditLog"("action", "createdAt");

CREATE INDEX "AdminAuditLog_targetType_targetId_idx"
ON "AdminAuditLog"("targetType", "targetId");

ALTER TABLE "AdminAuditLog"
ADD CONSTRAINT "AdminAuditLog_actorId_fkey"
FOREIGN KEY ("actorId") REFERENCES "User"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
