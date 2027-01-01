import supertest from "supertest";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { closeTestDb, connectTestDb } from "./test_db.js";

let api: ReturnType<typeof supertest>;

beforeAll(async () => {
  vi.stubEnv("TRUST_PROXY", "1");
  const { default: app } = await import("../app.js");
  api = supertest(app);
  await connectTestDb();
});

afterAll(closeTestDb);

// Proxy adds the address of the visitor at the end of this header
const loginFrom = async (forwardedFor: string) => {
  const response = await api
    .post("/api/auth/login")
    .set("X-Forwarded-For", forwardedFor)
    .send({ username: "nobody", password: "wrong-password" });
  return response.status;
};

describe("when server is behind a proxy", () => {
  test("only the visitor with 10 failed logins is blocked", async () => {
    for (let i = 0; i < 10; i++) {
      expect(await loginFrom("203.0.113.1")).toBe(401);
    }
    expect(await loginFrom("203.0.113.1")).toBe(429);
    expect(await loginFrom("203.0.113.2")).toBe(401);
  });

  test("visitor can not send a fake address to login again", async () => {
    expect(await loginFrom("198.51.100.9, 203.0.113.1")).toBe(429);
  });
});
