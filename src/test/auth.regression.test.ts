import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    pendingRegistration: {
      upsert: vi.fn(),
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
    emailOutbox: {
      create: vi.fn(),
    },
    $transaction: vi.fn(),
  },
  createSession: vi.fn(),
  deleteSession: vi.fn(),
  verifySession: vi.fn(),
  hash: vi.fn(),
  compare: vi.fn(),
  connection: vi.fn(),
  consumeRateLimit: vi.fn(),
  reserveAccountAttempt: vi.fn(),
  recordAccountFailure: vi.fn(),
  releaseAccountInflight: vi.fn(),
  resetAccountLimit: vi.fn(),
  getTrustedIp: vi.fn(),
  hmacIdentifier: vi.fn(),
  comparePasswordWithReservation: vi.fn(),
  consumeLoginChallenge: vi.fn(),
  issueLoginChallenge: vi.fn(),
  createRawToken: vi.fn(),
  hashToken: vi.fn(),
  encryptEmailPayload: vi.fn(),
  validateEmailOutboxEncryption: vi.fn(),
  hashPassword: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));
vi.mock("@/lib/auth", () => ({
  createSession: mocks.createSession,
  deleteSession: mocks.deleteSession,
  verifySession: mocks.verifySession,
}));
vi.mock("bcryptjs", () => ({
  hash: mocks.hash,
  compare: mocks.compare,
}));
vi.mock("@/lib/security-rate-limit", () => {
  class RateLimitUnavailableError extends Error {}

  return {
    consumeRateLimit: mocks.consumeRateLimit,
    reserveAccountAttempt: mocks.reserveAccountAttempt,
    recordAccountFailure: mocks.recordAccountFailure,
    releaseAccountInflight: mocks.releaseAccountInflight,
    resetAccountLimit: mocks.resetAccountLimit,
    RateLimitUnavailableError,
  };
});
vi.mock("@/lib/trusted-ip", () => {
  class TrustedIpUnavailableError extends Error {}

  return {
    getTrustedIp: mocks.getTrustedIp,
    TrustedIpUnavailableError,
  };
});
vi.mock("@/lib/tokens", () => ({
  hmacIdentifier: mocks.hmacIdentifier,
  createRawToken: mocks.createRawToken,
  hashToken: mocks.hashToken,
}));
vi.mock("@/lib/bcrypt-worker", () => ({
  comparePasswordWithReservation:
    mocks.comparePasswordWithReservation,
}));
vi.mock("@/lib/bcrypt-reservation", () => {
  class BcryptReservationUnavailableError extends Error {}

  return {
    BcryptReservationUnavailableError,
  };
});
vi.mock("@/lib/login-challenge", () => {
  class LoginChallengeError extends Error {}

  return {
    consumeLoginChallenge: mocks.consumeLoginChallenge,
    issueLoginChallenge: mocks.issueLoginChallenge,
    LoginChallengeError,
  };
});
vi.mock("@/lib/password", () => ({
  DUMMY_BCRYPT_HASH: "dummy-bcrypt-hash",
  hashPassword: mocks.hashPassword,
  passwordByteLength: (password: string) =>
    new TextEncoder().encode(password).byteLength,
}));
vi.mock("@/lib/email/encryption", () => ({
  encryptEmailPayload: mocks.encryptEmailPayload,
  validateEmailOutboxEncryption:
    mocks.validateEmailOutboxEncryption,
}));
vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();

  return {
    ...actual,
    connection: mocks.connection,
  };
});

import { POST as login } from "@/app/api/auth/login/route";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { GET as me } from "@/app/api/auth/me/route";
import { POST as activateRegistration } from "@/app/api/auth/register/activate/route";

describe("authentication regression baseline", () => {
  beforeEach(() => {
    mocks.createSession.mockResolvedValue(undefined);
    mocks.deleteSession.mockResolvedValue(undefined);
    mocks.verifySession.mockResolvedValue(null);
    mocks.hash.mockResolvedValue("hashed-password");
    mocks.compare.mockResolvedValue(false);
    mocks.connection.mockResolvedValue(undefined);
    mocks.consumeRateLimit.mockResolvedValue({
      allowed: true,
      retryAfterSeconds: 1,
    });
    mocks.reserveAccountAttempt.mockResolvedValue({
      allowed: true,
      generation: 1,
      retryAfterSeconds: 1,
    });
    mocks.recordAccountFailure.mockResolvedValue(true);
    mocks.releaseAccountInflight.mockResolvedValue(undefined);
    mocks.resetAccountLimit.mockResolvedValue(undefined);
    mocks.getTrustedIp.mockReturnValue("127.0.0.1");
    mocks.hmacIdentifier.mockImplementation(
      (value: string) => `hmac:${value}`
    );
    mocks.comparePasswordWithReservation.mockResolvedValue(false);
    mocks.consumeLoginChallenge.mockResolvedValue(true);
    mocks.issueLoginChallenge.mockResolvedValue({
      challengeId: "challenge-1",
      nonce: "nonce",
      difficulty: 18,
      expiresAt: new Date(),
    });
    mocks.createRawToken.mockReturnValue("raw-token");
    mocks.hashToken.mockReturnValue("hashed-token");
    mocks.encryptEmailPayload.mockReturnValue({
      payloadKeyId: "key-id",
      payloadCiphertext: "ciphertext",
      payloadIv: "iv",
      payloadTag: "tag",
    });
    mocks.validateEmailOutboxEncryption.mockReturnValue(undefined);
    mocks.hashPassword.mockResolvedValue("hashed-password");
    mocks.prisma.pendingRegistration.upsert.mockResolvedValue({
      id: "pending-1",
    });
    mocks.prisma.pendingRegistration.findUnique.mockResolvedValue({
      id: "pending-1",
      email: "test@example.com",
      usedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });
    mocks.prisma.pendingRegistration.updateMany.mockResolvedValue({
      count: 1,
    });
    mocks.prisma.emailOutbox.create.mockResolvedValue({
      id: "email-1",
    });
    mocks.prisma.$transaction.mockImplementation(
      async (callback: (tx: unknown) => unknown) =>
        callback(mocks.prisma)
    );
  });

  it("creates a pending registration without a session", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue(null);
    mocks.prisma.user.create.mockResolvedValue({
      id: "user-1",
      name: "Test User",
      email: "test@example.com",
      role: "USER",
    });

    const response = await register(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Test User",
          email: "TEST@example.com",
          password: "password123",
        }),
      })
    );

    expect(response.status).toBe(202);
    expect(mocks.prisma.pendingRegistration.upsert).toHaveBeenCalled();
    expect(mocks.prisma.emailOutbox.create).toHaveBeenCalled();
    expect(mocks.createSession).not.toHaveBeenCalled();
  });

  it("uses the same generic response for an existing account", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({ id: "user-1" });

    const response = await register(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Test User",
          email: "test@example.com",
          password: "password123",
        }),
      })
    );

    expect(response.status).toBe(202);
    expect(mocks.prisma.pendingRegistration.upsert).not.toHaveBeenCalled();
    expect(mocks.createSession).not.toHaveBeenCalled();
  });

  it("activates a pending registration without creating a session", async () => {
    const response = await activateRegistration(
      new Request("http://localhost/api/auth/register/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: "x".repeat(32),
          name: "Test User",
          password: "password123",
        }),
      })
    );

    expect(response.status).toBe(201);
    expect(mocks.prisma.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: "test@example.com",
        passwordHash: "hashed-password",
        emailVerifiedAt: expect.any(Date),
      }),
    });
    expect(mocks.createSession).not.toHaveBeenCalled();
  });

  it("logs in with a valid password", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      name: "Test User",
      email: "test@example.com",
      passwordHash: "hashed-password",
      role: "USER",
      status: "ACTIVE",
    });
    mocks.comparePasswordWithReservation.mockResolvedValue(true);

    const response = await login(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "TEST@example.com",
          password: "password123",
        }),
      })
    );

    expect(response.status).toBe(200);
    expect(mocks.createSession).toHaveBeenCalledWith("user-1");
  });

  it("uses the generic invalid-credentials response", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      name: "Test User",
      email: "test@example.com",
      passwordHash: "hashed-password",
      role: "USER",
      status: "ACTIVE",
    });
    mocks.comparePasswordWithReservation.mockResolvedValue(false);

    const response = await login(
      new Request("http://localhost/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "test@example.com",
          password: "wrong-password",
        }),
      })
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      message: "Invalid email or password.",
    });
  });

  it("logs out through the existing session utility", async () => {
    const response = await logout();

    expect(response.status).toBe(200);
    expect(mocks.deleteSession).toHaveBeenCalledOnce();
  });

  it("returns the authenticated user", async () => {
    mocks.verifySession.mockResolvedValue({ userId: "user-1" });
    mocks.prisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      name: "Test User",
      email: "test@example.com",
      phone: null,
      role: "USER",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    });

    const response = await me();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      user: expect.objectContaining({
        id: "user-1",
        email: "test@example.com",
      }),
    });
  });

  it("rejects unauthenticated auth-me requests", async () => {
    mocks.verifySession.mockResolvedValue(null);

    const response = await me();

    expect(response.status).toBe(401);
  });
});
