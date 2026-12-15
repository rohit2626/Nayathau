import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";

function getEncryptionConfig() {
  const keyConfig =
    process.env.EMAIL_OUTBOX_ENCRYPTION_KEY;
  const keyId =
    process.env.EMAIL_OUTBOX_ENCRYPTION_KEY_ID;

  if (!keyConfig || !keyId) {
    throw new Error(
      "Email outbox encryption configuration is missing."
    );
  }

  if (!keyConfig.startsWith("base64:")) {
    throw new Error(
      "EMAIL_OUTBOX_ENCRYPTION_KEY must use base64: format."
    );
  }

  const encodedKey = keyConfig.slice("base64:".length);
  const key = Buffer.from(encodedKey, "base64");

  if (
    key.length !== 32 ||
    key.toString("base64") !== encodedKey
  ) {
    throw new Error(
      "EMAIL_OUTBOX_ENCRYPTION_KEY must be a canonical 32-byte base64 key."
    );
  }

  return { key, keyId };
}

export function validateEmailOutboxEncryption() {
  getEncryptionConfig();
}

export type EncryptedPayload = {
  payloadKeyId: string;
  payloadCiphertext: string;
  payloadIv: string;
  payloadTag: string;
};

export function encryptEmailPayload(payload: object) {
  const { key, keyId } = getEncryptionConfig();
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
  const { key, keyId } = getEncryptionConfig();

  if (payload.payloadKeyId !== keyId) {
    throw new Error("Email payload key is not active.");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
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
