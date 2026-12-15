ALTER TYPE "SecurityRateLimitPurpose" ADD VALUE IF NOT EXISTS 'ENQUIRY';
ALTER TYPE "SecurityRateLimitPurpose" ADD VALUE IF NOT EXISTS 'LISTING_REPORT';
ALTER TYPE "SecurityRateLimitPurpose" ADD VALUE IF NOT EXISTS 'VERIFICATION_REQUEST';

ALTER TYPE "EmailTemplate" ADD VALUE IF NOT EXISTS 'NOTIFICATION';

CREATE TYPE "EnquiryStatus" AS ENUM (
    'NEW',
    'READ',
    'REPLIED',
    'CLOSED'
);

CREATE TYPE "ContactPreference" AS ENUM (
    'PHONE',
    'WHATSAPP',
    'EMAIL',
    'IN_APP'
);

CREATE TYPE "ReportReason" AS ENUM (
    'SUSPICIOUS',
    'MISLEADING',
    'DUPLICATE',
    'EXPIRED',
    'INAPPROPRIATE',
    'OTHER'
);

CREATE TYPE "ReportStatus" AS ENUM (
    'OPEN',
    'REVIEWED',
    'RESOLVED',
    'DISMISSED'
);

CREATE TYPE "VerificationRequestStatus" AS ENUM (
    'PENDING',
    'APPROVED',
    'REJECTED'
);

CREATE TYPE "ListingVerificationStatus" AS ENUM (
    'UNVERIFIED',
    'PENDING',
    'VERIFIED',
    'REJECTED'
);

CREATE TYPE "NotificationType" AS ENUM (
    'ENQUIRY_RECEIVED',
    'ENQUIRY_STATUS_CHANGED',
    'ENQUIRY_REPLIED',
    'REPORT_OUTCOME',
    'VERIFICATION_DECISION'
);

ALTER TABLE "Listing"
ADD COLUMN "verificationStatus" "ListingVerificationStatus"
NOT NULL DEFAULT 'UNVERIFIED',
ADD COLUMN "verifiedAt" TIMESTAMP(3),
ADD COLUMN "verifiedById" TEXT;

ALTER TABLE "Listing"
ADD CONSTRAINT "Listing_verifiedById_fkey"
FOREIGN KEY ("verifiedById") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "Listing_verificationStatus_idx"
ON "Listing"("verificationStatus");

CREATE TABLE "Enquiry" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "contactPreference" "ContactPreference" NOT NULL,
    "status" "EnquiryStatus" NOT NULL DEFAULT 'NEW',
    "ownerResponse" TEXT,
    "repliedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Enquiry_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Enquiry_listingId_idx" ON "Enquiry"("listingId");
CREATE INDEX "Enquiry_senderId_status_idx" ON "Enquiry"("senderId", "status");
CREATE INDEX "Enquiry_ownerId_status_idx" ON "Enquiry"("ownerId", "status");
CREATE INDEX "Enquiry_createdAt_idx" ON "Enquiry"("createdAt");

ALTER TABLE "Enquiry"
ADD CONSTRAINT "Enquiry_listingId_fkey"
FOREIGN KEY ("listingId") REFERENCES "Listing"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Enquiry"
ADD CONSTRAINT "Enquiry_senderId_fkey"
FOREIGN KEY ("senderId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Enquiry"
ADD CONSTRAINT "Enquiry_ownerId_fkey"
FOREIGN KEY ("ownerId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ListingReport" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "reason" "ReportReason" NOT NULL,
    "description" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "resolutionNote" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ListingReport_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ListingReport_listingId_status_idx"
ON "ListingReport"("listingId", "status");

CREATE INDEX "ListingReport_reporterId_status_idx"
ON "ListingReport"("reporterId", "status");

CREATE INDEX "ListingReport_reviewedById_idx"
ON "ListingReport"("reviewedById");

CREATE UNIQUE INDEX "ListingReport_active_unique"
ON "ListingReport"("listingId", "reporterId")
WHERE "status" IN ('OPEN', 'REVIEWED');

ALTER TABLE "ListingReport"
ADD CONSTRAINT "ListingReport_listingId_fkey"
FOREIGN KEY ("listingId") REFERENCES "Listing"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ListingReport"
ADD CONSTRAINT "ListingReport_reporterId_fkey"
FOREIGN KEY ("reporterId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ListingReport"
ADD CONSTRAINT "ListingReport_reviewedById_fkey"
FOREIGN KEY ("reviewedById") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "ListingVerificationRequest" (
    "id" TEXT NOT NULL,
    "listingId" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "requestMessage" TEXT,
    "status" "VerificationRequestStatus" NOT NULL DEFAULT 'PENDING',
    "reviewNote" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ListingVerificationRequest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ListingVerificationRequest_listingId_status_idx"
ON "ListingVerificationRequest"("listingId", "status");

CREATE INDEX "ListingVerificationRequest_requesterId_status_idx"
ON "ListingVerificationRequest"("requesterId", "status");

CREATE INDEX "ListingVerificationRequest_reviewedById_idx"
ON "ListingVerificationRequest"("reviewedById");

CREATE UNIQUE INDEX "ListingVerificationRequest_pending_unique"
ON "ListingVerificationRequest"("listingId")
WHERE "status" = 'PENDING';

ALTER TABLE "ListingVerificationRequest"
ADD CONSTRAINT "ListingVerificationRequest_listingId_fkey"
FOREIGN KEY ("listingId") REFERENCES "Listing"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ListingVerificationRequest"
ADD CONSTRAINT "ListingVerificationRequest_requesterId_fkey"
FOREIGN KEY ("requesterId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ListingVerificationRequest"
ADD CONSTRAINT "ListingVerificationRequest_reviewedById_fkey"
FOREIGN KEY ("reviewedById") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "link" TEXT,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Notification_userId_readAt_idx"
ON "Notification"("userId", "readAt");

CREATE INDEX "Notification_userId_createdAt_idx"
ON "Notification"("userId", "createdAt");

ALTER TABLE "Notification"
ADD CONSTRAINT "Notification_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
