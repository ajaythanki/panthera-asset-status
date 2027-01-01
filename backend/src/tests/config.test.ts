import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

beforeEach(() => {
  vi.resetModules(); // config is read again in every test
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const loadConfig = () => import("../utils/config.js");

describe("when server config is loaded", () => {
  test.each(["", "short"])("secret '%s' is rejected", async (secret) => {
    vi.stubEnv("JWT_SECRET", secret);
    await expect(loadConfig()).rejects.toThrow("JWT_SECRET");
  });

  test("cookie is secure, unless it is turned off", async () => {
    vi.stubEnv("COOKIE_SECURE", "");
    expect((await loadConfig()).COOKIE_SECURE).toBe(true);

    vi.resetModules();
    vi.stubEnv("COOKIE_SECURE", "false");
    expect((await loadConfig()).COOKIE_SECURE).toBe(false);
  });

  test("proxy is not trusted, unless it is added in the config", async () => {
    vi.stubEnv("TRUST_PROXY", "");
    expect((await loadConfig()).TRUST_PROXY).toBe(0);

    vi.resetModules();
    vi.stubEnv("TRUST_PROXY", "2");
    expect((await loadConfig()).TRUST_PROXY).toBe(2);
  });

  // Trusting every proxy by mistake would allow fake addresses
  test.each(["true", "-1", "1.5"])("proxy count '%s' is rejected", async (count) => {
    vi.stubEnv("TRUST_PROXY", count);
    await expect(loadConfig()).rejects.toThrow("TRUST_PROXY");
  });
});
