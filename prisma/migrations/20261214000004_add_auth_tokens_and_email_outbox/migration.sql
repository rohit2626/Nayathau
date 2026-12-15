CREATE TYPE "EmailTemplate" AS ENUM (
    'EMAIL_VERIFICATION',
    'PASSWORD_RESET',
    'ACCOUNT_ACTIVATION'
);

CREATE TYPE "EmailOutboxStatus" AS ENUM (
    'PENDING',
    'SENDING',
    'SENT',
    'FAILED'
);

CREATE TABLE "EmailVerificationToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmailVerificationToken_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EmailVerificationToken_tokenHash_key"
ON "EmailVerificationToken"("tokenHash");

CREATE INDEX "EmailVerificationToken_userId_idx"
ON "EmailVerificationToken"("userId");

CREATE INDEX "EmailVerificationToken_expiresAt_idx"
ON "EmailVerificationToken"("expiresAt");

ALTER TABLE "EmailVerificationToken"
ADD CONSTRAINT "EmailVerificationToken_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "PasswordResetToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PasswordResetToken_tokenHash_key"
ON "PasswordResetToken"("tokenHash");

CREATE INDEX "PasswordResetToken_userId_idx"
ON "PasswordResetToken"("userId");

CREATE INDEX "PasswordResetToken_expiresAt_idx"
ON "PasswordResetToken"("expiresAt");

ALTER TABLE "PasswordResetToken"
ADD CONSTRAINT "PasswordResetToken_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "EmailOutbox" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "pendingRegistrationId" TEXT,
    "template" "EmailTemplate" NOT NULL,
    "recipientEmail" TEXT NOT NULL,
    "payloadKeyId" TEXT,
    "payloadCiphertext" TEXT,
    "payloadIv" TEXT,
    "payloadTag" TEXT,
    "payloadClearedAt" TIMESTAMP(3),
    "status" "EmailOutboxStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "claimId" TEXT,
    "claimExpiresAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "lastErrorCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmailOutbox_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "EmailOutbox_status_nextAttemptAt_idx"
ON "EmailOutbox"("status", "nextAttemptAt");

CREATE INDEX "EmailOutbox_userId_idx"
ON "EmailOutbox"("userId");

CREATE INDEX "EmailOutbox_pendingRegistrationId_idx"
ON "EmailOutbox"("pendingRegistrationId");

ALTER TABLE "EmailOutbox"
ADD CONSTRAINT "EmailOutbox_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "EmailOutbox"
ADD CONSTRAINT "EmailOutbox_pendingRegistrationId_fkey"
FOREIGN KEY ("pendingRegistrationId") REFERENCES "PendingRegistration"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "EmailOutbox"
ADD CONSTRAINT "EmailOutbox_owner_check"
CHECK (
    ("userId" IS NOT NULL AND "pendingRegistrationId" IS NULL)
    OR
    ("userId" IS NULL AND "pendingRegistrationId" IS NOT NULL)
);

ALTER TABLE "EmailOutbox"
ADD CONSTRAINT "EmailOutbox_status_fields_check"
CHECK (
    (
        "status" IN ('PENDING', 'SENDING', 'FAILED')
        AND "payloadCiphertext" IS NOT NULL
        AND "payloadIv" IS NOT NULL
        AND "payloadTag" IS NOT NULL
        AND "payloadKeyId" IS NOT NULL
        AND "payloadClearedAt" IS NULL
    )
    OR
    (
        "status" = 'SENT'
        AND "payloadCiphertext" IS NULL
        AND "payloadIv" IS NULL
        AND "payloadTag" IS NULL
        AND "payloadKeyId" IS NULL
        AND "payloadClearedAt" IS NOT NULL
        AND "sentAt" IS NOT NULL
    )
);

ALTER TABLE "EmailOutbox"
ADD CONSTRAINT "EmailOutbox_attempts_check"
CHECK ("attempts" >= 0);
