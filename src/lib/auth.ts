import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const COOKIE_NAME = "naya-thau-session";
const SESSION_DURATION = 7 * 24 * 60 * 60;

const secret = process.env.AUTH_SECRET;

if (!secret) {
  throw new Error("AUTH_SECRET is missing from environment variables");
}

const key = new TextEncoder().encode(secret);

export async function createSession(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { sessionVersion: true },
  });

  if (!user) {
    throw new Error("User not found");
  }

  const token = await new SignJWT({
    userId,
    sessionVersion: user.sessionVersion,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(key);

  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION,
  });
}

export async function verifySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, key);

    if (
      typeof payload.userId !== "string" ||
      typeof payload.sessionVersion !== "number"
    ) {
      return null;
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        sessionVersion: true,
        status: true,
      },
    });

    if (
      !user ||
      user.status !== "ACTIVE" ||
      user.sessionVersion !== payload.sessionVersion
    ) {
      return null;
    }

    return { userId: payload.userId };
  } catch {
    return null;
  }
}

export async function deleteSession() {
  const session = await verifySession();

  if (session) {
    await prisma.user.update({
      where: { id: session.userId },
      data: {
        sessionVersion: { increment: 1 },
      },
    });
  }

  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
