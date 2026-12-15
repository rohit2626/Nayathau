import { PrismaNeon } from "@prisma/adapter-neon";

import { PrismaClient } from "@/generated/prisma/client";

export const testDatabaseUrl = process.env.TEST_DATABASE_URL;

export function createTestPrisma() {
  if (!testDatabaseUrl) {
    throw new Error(
      "TEST_DATABASE_URL is required for database integration tests."
    );
  }

  const adapter = new PrismaNeon({
    connectionString: testDatabaseUrl,
  });

  return new PrismaClient({ adapter });
}
