import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";

type EncryptionConfig = {
  key: Buffer;
  keyId: string;
};

function parseEncryptionConfig(
  keyConfig: string | undefined,
  keyId: string | undefined,
  name: string
) {
  if (!keyConfig || !keyId) {
    throw new Error(
      `${name} encryption configuration is missing.`
    );
  }

  if (!keyConfig.startsWith("base64:")) {
    throw new Error(
      `${name} must use base64: format.`
    );
  }

  const encodedKey = keyConfig.slice("base64:".length);
  const key = Buffer.from(encodedKey, "base64");

  if (
    key.length !== 32 ||
    key.toString("base64") !== encodedKey
  ) {
    throw new Error(
      `${name} must be a canonical 32-byte base64 key.`
    );
  }

  return { key, keyId };
}

function getActiveEncryptionConfig() {
  return parseEncryptionConfig(
    process.env.EMAIL_OUTBOX_ENCRYPTION_KEY,
    process.env.EMAIL_OUTBOX_ENCRYPTION_KEY_ID,
    "EMAIL_OUTBOX_ENCRYPTION_KEY"
  );
}

function getPreviousEncryptionConfig():
  | EncryptionConfig
  | null {
  const keyConfig =
    process.env.EMAIL_OUTBOX_ENCRYPTION_KEY_PREVIOUS;
  const keyId =
    process.env.EMAIL_OUTBOX_ENCRYPTION_KEY_PREVIOUS_ID;

  if (!keyConfig && !keyId) {
    return null;
  }

  if (!keyConfig || !keyId) {
    throw new Error(
      "Previous email outbox encryption configuration is incomplete."
    );
  }

  return parseEncryptionConfig(
    keyConfig,
    keyId,
    "EMAIL_OUTBOX_ENCRYPTION_KEY_PREVIOUS"
  );
}

function getEncryptionConfigs() {
  const active = getActiveEncryptionConfig();
  const previous = getPreviousEncryptionConfig();

  if (previous?.keyId === active.keyId) {
    throw new Error(
      "Previous email outbox encryption key ID must differ."
    );
  }

  return { active, previous };
}

// Rotation: set the active key to the new key and the previous key to the
// old key. Keep the previous pair until all outbox rows with the old key ID
// have been sent and cleared, then remove the previous pair.

export function validateEmailOutboxEncryption() {
  getEncryptionConfigs();
}

export type EncryptedPayload = {
  payloadKeyId: string;
  payloadCiphertext: string;
  payloadIv: string;
  payloadTag: string;
};

export function encryptEmailPayload(payload: object) {
  const { active } = getEncryptionConfigs();
  const { key, keyId } = active;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);

  const plaintext = Buffer.from(
    JSON.stringify(payload),
    "utf8"
  );
  const ciphertext = Buffer.concat([
    cipher.update(plaintext),
    cipher.final(),
  ]);

  return {
    payloadKeyId: keyId,
    payloadCiphertext: ciphertext.toString("base64"),
    payloadIv: iv.toString("base64"),
    payloadTag: cipher.getAuthTag().toString("base64"),
  } satisfies EncryptedPayload;
}

export function decryptEmailPayload(
  payload: EncryptedPayload
) {
  const { active, previous } = getEncryptionConfigs();

  const config =
    payload.payloadKeyId === active.keyId
      ? active
      : payload.payloadKeyId === previous?.keyId
        ? previous
        : null;

  if (!config) {
    throw new Error("Email payload key is not active.");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    config.key,
    Buffer.from(payload.payloadIv, "base64")
  );

  decipher.setAuthTag(
    Buffer.from(payload.payloadTag, "base64")
  );

  const plaintext = Buffer.concat([
    decipher.update(
      Buffer.from(payload.payloadCiphertext, "base64")
    ),
    decipher.final(),
  ]);

  return JSON.parse(plaintext.toString("utf8")) as object;
}
