import { compare, hash } from "bcryptjs";

export const DUMMY_BCRYPT_HASH =
  "$2b$12$rtnRl2CPZWdl.W9imPObxeyZQpBZafUxGkWHF8SA8ym0kL3CG.PQG";

export function passwordByteLength(password: string) {
  return new TextEncoder().encode(password).byteLength;
}

export function validatePassword(
  password: string,
  minimumLength = 8
) {
  return (
    password.length >= minimumLength &&
    passwordByteLength(password) <= 72
  );
}

export async function hashPassword(password: string) {
  if (!validatePassword(password)) {
    throw new Error("Invalid password.");
  }

  return hash(password, 12);
}

export async function comparePassword(
  password: string,
  passwordHash: string
) {
  if (passwordByteLength(password) > 72) {
    throw new Error("Password is too long.");
  }

  return compare(password, passwordHash);
}
