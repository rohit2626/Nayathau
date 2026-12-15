import { describe, expect, it } from "vitest";

import { createTestPrisma, testDatabaseUrl } from "@/test/db";

describe.skipIf(!testDatabaseUrl)("test database configuration", () => {
  it("connects to a separate test database", async () => {
    const prisma = createTestPrisma();

    try {
      await expect(prisma.$queryRaw`SELECT 1`).resolves.toBeDefined();
    } finally {
      await prisma.$disconnect();
    }
  });
});
