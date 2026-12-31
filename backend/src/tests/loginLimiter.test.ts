import supertest from "supertest";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import app from "../app.js";
import { createUser, loginAs, password } from "./test_auth.js";
import { closeTestDb, connectTestDb } from "./test_db.js";

const api = supertest(app);

beforeAll(async () => {
  await connectTestDb();
  await createUser("viewer");
});

afterAll(closeTestDb);

describe("when password is wrong many times", () => {
  test("login is blocked after 10 failed logins", async () => {
    // successful logins are not counted
    await loginAs("viewer");

    for (let i = 0; i < 10; i++) {
      await api
        .post("/api/auth/login")
        .send({ username: "viewer", password: "wrong-password" })
        .expect(401);
    }

    const response = await api
      .post("/api/auth/login")
      .send({ username: "viewer", password })
      .expect(429);
    expect(response.body.success).toBe(false);
  });
});
