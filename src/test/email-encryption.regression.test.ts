import { afterEach, describe, expect, it, vi } from "vitest";

import {
  decryptEmailPayload,
  encryptEmailPayload,
} from "@/lib/email/encryption";

function keyConfig(value: number) {
  return `base64:${Buffer.alloc(32, value).toString("base64")}`;
}

describe("email outbox encryption key compatibility", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("decrypts existing payloads after active key rotation", () => {
    vi.stubEnv(
      "EMAIL_OUTBOX_ENCRYPTION_KEY",
      keyConfig(1)
    );
    vi.stubEnv("EMAIL_OUTBOX_ENCRYPTION_KEY_ID", "old-key");

    const oldPayload = encryptEmailPayload({
      token: "old-token",
    });

    vi.stubEnv(
      "EMAIL_OUTBOX_ENCRYPTION_KEY",
      keyConfig(2)
    );
    vi.stubEnv("EMAIL_OUTBOX_ENCRYPTION_KEY_ID", "new-key");
    vi.stubEnv(
      "EMAIL_OUTBOX_ENCRYPTION_KEY_PREVIOUS",
      keyConfig(1)
    );
    vi.stubEnv(
      "EMAIL_OUTBOX_ENCRYPTION_KEY_PREVIOUS_ID",
      "old-key"
    );

    expect(decryptEmailPayload(oldPayload)).toEqual({
      token: "old-token",
    });

    const newPayload = encryptEmailPayload({
      token: "new-token",
    });

    expect(newPayload.payloadKeyId).toBe("new-key");
    expect(decryptEmailPayload(newPayload)).toEqual({
      token: "new-token",
    });
  });

  it("rejects incomplete previous key configuration", () => {
    vi.stubEnv(
      "EMAIL_OUTBOX_ENCRYPTION_KEY",
      keyConfig(2)
    );
    vi.stubEnv("EMAIL_OUTBOX_ENCRYPTION_KEY_ID", "new-key");
    vi.stubEnv(
      "EMAIL_OUTBOX_ENCRYPTION_KEY_PREVIOUS",
      keyConfig(1)
    );

    expect(() =>
      encryptEmailPayload({ token: "new-token" })
    ).toThrow(
      "Previous email outbox encryption configuration is incomplete."
    );
  });
});
