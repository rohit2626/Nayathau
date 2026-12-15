CREATE TABLE "PendingRegistration" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "resendAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PendingRegistration_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PendingRegistration_email_key"
ON "PendingRegistration"("email");

CREATE UNIQUE INDEX "PendingRegistration_tokenHash_key"
ON "PendingRegistration"("tokenHash");

CREATE INDEX "PendingRegistration_expiresAt_idx"
ON "PendingRegistration"("expiresAt");

ALTER TABLE "PendingRegistration"
ADD CONSTRAINT "PendingRegistration_expiry_check"
CHECK ("expiresAt" > "createdAt");

ALTER TABLE "PendingRegistration"
ADD CONSTRAINT "PendingRegistration_resend_check"
CHECK ("resendAt" >= "createdAt");

ALTER TABLE "PendingRegistration"
ADD CONSTRAINT "PendingRegistration_used_check"
CHECK ("usedAt" IS NULL OR "usedAt" >= "createdAt");
