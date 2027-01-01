import supertest from "supertest";
import { expect, test, vi } from "vitest";

test("browser is asked to load everything with https, if server uses it", async () => {
  vi.stubEnv("COOKIE_SECURE", "true");
  const { default: app } = await import("../app.js");

  const response = await supertest(app).get("/api/unknown");
  expect(response.headers["content-security-policy"]).toContain(
    "upgrade-insecure-requests"
  );
});
