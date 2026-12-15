import { createHmac, randomBytes } from "node:crypto";

export function getAuthSecret() {
  const secret = process.env.AUTH_SECRET;

  if (!secret) {
    throw new Error("AUTH_SECRET is missing from environment variables");
  }

  if (
    process.env.NODE_ENV === "production" &&
    (
      Buffer.byteLength(secret, "utf8") < 32 ||
      new Set(secret).size < 8
    )
  ) {
    throw new Error(
      "AUTH_SECRET must be at least 32 bytes with sufficient entropy in production."
    );
  }

  return secret;
}

function getAuthKey() {
  return Buffer.from(getAuthSecret());
}

export function createRawToken() {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string) {
  return createHmac("sha256", getAuthKey())
    .update(token)
    .digest("hex");
}

export function hmacIdentifier(identifier: string) {
  return createHmac("sha256", getAuthKey())
    .update(identifier)
    .digest("hex");
}
