import { prisma } from "@/lib/prisma";

type Purpose =
  | "LOGIN"
  | "LOGIN_CHALLENGE"
  | "PASSWORD_RESET_REQUEST"
  | "EMAIL_VERIFICATION_REQUEST"
  | "REGISTRATION"
  | "REGISTRATION_ACTIVATION"
  | "ENQUIRY"
  | "LISTING_REPORT"
  | "VERIFICATION_REQUEST";

type Scope = "ACCOUNT" | "IP" | "GLOBAL";

export class RateLimitUnavailableError extends Error {
  constructor() {
    super("Rate limit database is unavailable.");
    this.name = "RateLimitUnavailableError";
  }
}

export async function consumeRateLimit({
  purpose,
  scope,
  key,
  limit,
  windowSeconds,
  cooldownSeconds = 0,
}: {
  purpose: Purpose;
  scope: Scope;
  key: string;
  limit: number;
  windowSeconds: number;
  cooldownSeconds?: number;
}) {
  try {
    const rows = await prisma.$queryRaw<
      Array<{
        attempts: number;
        expires_at: Date;
        cooldown_until: Date | null;
      }>
    >`
      WITH upsert AS (
        INSERT INTO "SecurityRateLimit" (
          "purpose",
          "scope",
          "key",
          "attempts",
          "generation",
          "windowStartedAt",
          "expiresAt",
          "cooldownUntil"
        )
        VALUES (
          CAST(${purpose} AS "SecurityRateLimitPurpose"),
          CAST(${scope} AS "SecurityRateLimitScope"),
          ${key},
          1,
          0,
          now(),
          now() + (${windowSeconds} * interval '1 second'),
          CASE
            WHEN ${cooldownSeconds} > 0
              THEN now() + (${cooldownSeconds} * interval '1 second')
            ELSE NULL
          END
        )
        ON CONFLICT ("purpose", "scope", "key") DO UPDATE
        SET
          "attempts" = CASE
            WHEN "SecurityRateLimit"."cooldownUntil" > now()
              THEN ${limit + 1}
            WHEN "SecurityRateLimit"."expiresAt" <= now()
              THEN 1
            WHEN "SecurityRateLimit"."attempts" < ${limit}
              THEN "SecurityRateLimit"."attempts" + 1
            ELSE ${limit + 1}
          END,
          "windowStartedAt" = CASE
            WHEN "SecurityRateLimit"."expiresAt" <= now()
              THEN now()
            ELSE "SecurityRateLimit"."windowStartedAt"
          END,
          "expiresAt" = CASE
            WHEN "SecurityRateLimit"."expiresAt" <= now()
              THEN now() + (${windowSeconds} * interval '1 second')
            ELSE "SecurityRateLimit"."expiresAt"
          END,
          "cooldownUntil" = CASE
            WHEN "SecurityRateLimit"."cooldownUntil" > now()
              THEN "SecurityRateLimit"."cooldownUntil"
            WHEN ${cooldownSeconds} > 0
              THEN now() + (${cooldownSeconds} * interval '1 second')
            ELSE NULL
          END
        RETURNING "attempts", "expiresAt", "cooldownUntil"
      )
      SELECT
        "attempts",
        "expiresAt" AS "expires_at",
        "cooldownUntil" AS "cooldown_until"
      FROM upsert
    `;

    const row = rows[0];

    if (!row) {
      throw new RateLimitUnavailableError();
    }

    const retryAt = Math.max(
      row.expires_at.getTime(),
      row.cooldown_until?.getTime() ?? 0
    );

    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((retryAt - Date.now()) / 1000)
    );

    return {
      allowed: row.attempts <= limit,
      retryAfterSeconds,
    };
  } catch (error) {
    if (error instanceof RateLimitUnavailableError) {
      throw error;
    }

    throw new RateLimitUnavailableError();
  }
}

export async function reserveAccountAttempt(accountKey: string) {
  try {
    const rows = await prisma.$queryRaw<
      Array<{
        attempts: number;
        inflight: number;
        generation: number;
        expires_at: Date;
      }>
    >`
      WITH upsert AS (
        INSERT INTO "SecurityRateLimit" (
          "purpose",
          "scope",
          "key",
          "attempts",
          "inflight",
          "generation",
          "windowStartedAt",
          "expiresAt"
        )
        VALUES (
          'LOGIN'::"SecurityRateLimitPurpose",
          'ACCOUNT'::"SecurityRateLimitScope",
          ${accountKey},
          0,
          1,
          0,
          now(),
          now() + interval '15 minutes'
        )
        ON CONFLICT ("purpose", "scope", "key") DO UPDATE
        SET
          "attempts" = CASE
            WHEN "SecurityRateLimit"."expiresAt" <= now()
              THEN 0
            ELSE "SecurityRateLimit"."attempts"
          END,
          "inflight" = CASE
            WHEN "SecurityRateLimit"."expiresAt" <= now()
              THEN 1
            WHEN "SecurityRateLimit"."attempts" +
              "SecurityRateLimit"."inflight" < 5
              THEN "SecurityRateLimit"."inflight" + 1
            ELSE "SecurityRateLimit"."inflight"
          END,
          "generation" = CASE
            WHEN "SecurityRateLimit"."expiresAt" <= now()
              THEN "SecurityRateLimit"."generation" + 1
            ELSE "SecurityRateLimit"."generation"
          END,
          "windowStartedAt" = CASE
            WHEN "SecurityRateLimit"."expiresAt" <= now()
              THEN now()
            ELSE "SecurityRateLimit"."windowStartedAt"
          END,
          "expiresAt" = CASE
            WHEN "SecurityRateLimit"."expiresAt" <= now()
              THEN now() + interval '15 minutes'
            ELSE "SecurityRateLimit"."expiresAt"
          END
        RETURNING "attempts", "inflight", "generation", "expiresAt"
      )
      SELECT
        "attempts",
        "inflight",
        "generation",
        "expiresAt" AS "expires_at"
      FROM upsert
    `;

    const row = rows[0];

    if (!row) {
      throw new RateLimitUnavailableError();
    }

    return {
      allowed: row.attempts + row.inflight <= 5,
      generation: row.generation,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil(
          (row.expires_at.getTime() - Date.now()) / 1000
        )
      ),
    };
  } catch (error) {
    if (error instanceof RateLimitUnavailableError) {
      throw error;
    }

    throw new RateLimitUnavailableError();
  }
}

export async function recordAccountFailure(
  accountKey: string,
  generation: number
) {
  const rows = await prisma.$queryRaw<Array<{ value: number }>>`
    UPDATE "SecurityRateLimit"
    SET
      "attempts" = LEAST("attempts" + 1, 5),
      "inflight" = GREATEST("inflight" - 1, 0)
    WHERE
      "purpose" = 'LOGIN'::"SecurityRateLimitPurpose"
      AND "scope" = 'ACCOUNT'::"SecurityRateLimitScope"
      AND "key" = ${accountKey}
      AND "generation" = ${generation}
    RETURNING 1 AS value
  `;

  return rows.length === 1;
}

export async function releaseAccountInflight(
  accountKey: string,
  generation: number
) {
  const rows = await prisma.$queryRaw<Array<{ value: number }>>`
    UPDATE "SecurityRateLimit"
    SET "inflight" = GREATEST("inflight" - 1, 0)
    WHERE
      "purpose" = 'LOGIN'::"SecurityRateLimitPurpose"
      AND "scope" = 'ACCOUNT'::"SecurityRateLimitScope"
      AND "key" = ${accountKey}
      AND "generation" = ${generation}
    RETURNING 1 AS value
  `;

  if (rows.length !== 1) {
    throw new RateLimitUnavailableError();
  }
}

export async function resetAccountLimit(
  accountKey: string,
  generation: number
) {
  const result = await prisma.securityRateLimit.updateMany({
    where: {
      purpose: "LOGIN",
      scope: "ACCOUNT",
      key: accountKey,
      generation,
    },
    data: {
      attempts: 0,
      inflight: 0,
      generation: { increment: 1 },
      windowStartedAt: new Date(),
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    },
  });

  if (result.count !== 1) {
    throw new RateLimitUnavailableError();
  }
}
