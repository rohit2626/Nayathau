import { createHash, randomBytes } from "node:crypto";

import { prisma } from "@/lib/prisma";

export class LoginChallengeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LoginChallengeError";
  }
}

export async function issueLoginChallenge(
  accountKey: string,
  ipKey: string
) {
  const nonce = randomBytes(16).toString("base64url");
  const difficulty = 18;
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

  const challenge = await prisma.loginChallenge.create({
    data: {
      accountKey,
      ipKey,
      nonce,
      difficulty,
      expiresAt,
    },
  });

  return {
    challengeId: challenge.id,
    nonce,
    difficulty,
    expiresAt,
  };
}

export async function consumeLoginChallenge({
  challengeId,
  accountKey,
  ipKey,
  solution,
}: {
  challengeId: string;
  accountKey: string;
  ipKey: string;
  solution: string;
}) {
  const challenge = await prisma.loginChallenge.findUnique({
    where: { id: challengeId },
  });

  if (
    !challenge ||
    challenge.accountKey !== accountKey ||
    challenge.ipKey !== ipKey ||
    challenge.usedAt ||
    challenge.expiresAt <= new Date()
  ) {
    throw new LoginChallengeError("Invalid challenge.");
  }

  const digest = createHash("sha256")
    .update(`${challenge.nonce}:${solution}`)
    .digest();

  const requiredBytes = Math.ceil(challenge.difficulty / 8);
  const prefix = digest.subarray(0, requiredBytes);
  const mask = (1 << (8 - (challenge.difficulty % 8 || 8))) - 1;

  const valid =
    challenge.difficulty % 8 === 0
      ? prefix.every((byte) => byte === 0)
      : prefix
          .subarray(0, requiredBytes - 1)
          .every((byte) => byte === 0) &&
        (prefix[requiredBytes - 1] & mask) === 0;

  if (!valid) {
    throw new LoginChallengeError("Invalid challenge solution.");
  }

  const result = await prisma.loginChallenge.updateMany({
    where: {
      id: challengeId,
      accountKey,
      ipKey,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    data: {
      usedAt: new Date(),
    },
  });

  if (result.count !== 1) {
    throw new LoginChallengeError("Challenge already used.");
  }

  return true;
}
