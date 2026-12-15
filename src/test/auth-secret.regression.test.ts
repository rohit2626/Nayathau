import { afterEach, describe, expect, it, vi } from "vitest";

import { getAuthSecret } from "@/lib/tokens";

describe("AUTH_SECRET validation", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("accepts a strong production secret", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv(
      "AUTH_SECRET",
      "aB3$dE5!fG7#hJ9%kL2@mN4^pQ6&rS8*"
    );

    expect(getAuthSecret()).toBe(
      "aB3$dE5!fG7#hJ9%kL2@mN4^pQ6&rS8*"
    );
  });

  it("rejects a weak production secret", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("AUTH_SECRET", "short");

    expect(() => getAuthSecret()).toThrow(
      "AUTH_SECRET must be at least 32 bytes with sufficient entropy in production."
    );
  });

  it("rejects a repetitive production secret", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("AUTH_SECRET", "a".repeat(32));

    expect(() => getAuthSecret()).toThrow(
      "AUTH_SECRET must be at least 32 bytes with sufficient entropy in production."
    );
  });

  it("preserves local development compatibility", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("AUTH_SECRET", "short");

    expect(getAuthSecret()).toBe("short");
  });
});
