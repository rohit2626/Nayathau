import { createHmac, randomBytes } from "node:crypto";

const secret = process.env.AUTH_SECRET;

if (!secret) {
  throw new Error("AUTH_SECRET is missing from environment variables");
}

const key = Buffer.from(secret);

export function createRawToken() {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string) {
  return createHmac("sha256", key).update(token).digest("hex");
}

export function hmacIdentifier(identifier: string) {
  return createHmac("sha256", key)
    .update(identifier)
    .digest("hex");
}
