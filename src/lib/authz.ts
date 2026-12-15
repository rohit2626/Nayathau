import { prisma } from "@/lib/prisma";
import { verifySession } from "@/lib/auth";

export async function requireSession() {
  return verifySession();
}

export async function requireAdmin() {
  const session = await verifySession();

  if (!session) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      role: true,
      status: true,
    },
  });

  if (user?.role !== "ADMIN" || user.status !== "ACTIVE") {
    return null;
  }

  return session;
}
