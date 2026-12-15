CREATE TYPE "SecurityRateLimitPurpose" AS ENUM (
    'LOGIN',
    'LOGIN_CHALLENGE',
    'PASSWORD_RESET_REQUEST',
    'EMAIL_VERIFICATION_REQUEST',
    'REGISTRATION',
    'REGISTRATION_ACTIVATION'
);

CREATE TYPE "SecurityRateLimitScope" AS ENUM (
    'ACCOUNT',
    'IP',
    'GLOBAL'
);

CREATE TYPE "BcryptReservationScope" AS ENUM (
    'GLOBAL',
    'ACCOUNT'
);

CREATE TABLE "SecurityRateLimit" (
    "purpose" "SecurityRateLimitPurpose" NOT NULL,
    "scope" "SecurityRateLimitScope" NOT NULL,
    "key" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "inflight" INTEGER NOT NULL DEFAULT 0,
    "generation" INTEGER NOT NULL DEFAULT 0,
    "windowStartedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "cooldownUntil" TIMESTAMP(3),

    CONSTRAINT "SecurityRateLimit_pkey"
    PRIMARY KEY ("purpose", "scope", "key")
);

CREATE INDEX "SecurityRateLimit_expiresAt_idx"
ON "SecurityRateLimit"("expiresAt");

CREATE TABLE "BcryptReservation" (
    "id" TEXT NOT NULL,
    "scope" "BcryptReservationScope" NOT NULL,
    "key" TEXT NOT NULL,
    "ownerProcessId" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "heartbeatAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BcryptReservation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BcryptReservation_workerId_key"
ON "BcryptReservation"("workerId");

CREATE INDEX "BcryptReservation_scope_key_idx"
ON "BcryptReservation"("scope", "key");

CREATE INDEX "BcryptReservation_heartbeatAt_idx"
ON "BcryptReservation"("heartbeatAt");

CREATE TABLE "LoginChallenge" (
    "id" TEXT NOT NULL,
    "accountKey" TEXT NOT NULL,
    "ipKey" TEXT NOT NULL,
    "nonce" TEXT NOT NULL,
    "difficulty" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LoginChallenge_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "LoginChallenge_accountKey_expiresAt_idx"
ON "LoginChallenge"("accountKey", "expiresAt");

CREATE INDEX "LoginChallenge_ipKey_expiresAt_idx"
ON "LoginChallenge"("ipKey", "expiresAt");
