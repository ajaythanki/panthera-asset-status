import jwt from "jsonwebtoken";
import supertest from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import app from "../app.js";
import User from "../models/user.js";
import { JWT_SECRET } from "../utils/config.js";
import { createUser, loginAs, password } from "./test_auth.js";
import { closeTestDb, connectTestDb } from "./test_db.js";

const api = supertest(app);

let viewerId = "";

beforeAll(async () => {
  await connectTestDb();
  await User.init(); // wait for the unique index
});

afterAll(closeTestDb);

beforeEach(async () => {
  await User.deleteMany({});
  await createUser("operator");
  const viewer = await createUser("viewer");
  viewerId = viewer.id;
});

describe("login", () => {
  test("succeeds with correct username and password", async () => {
    const response = await api
      .post("/api/auth/login")
      .send({ username: "viewer", password })
      .expect(200);

    expect(response.body).toEqual({
      success: true,
      message: "Logged In Successfully",
      user: { username: "viewer", role: "viewer" },
    });
  });

  test("token is only in the cookie and javascript can not read it", async () => {
    const response = await api
      .post("/api/auth/login")
      .send({ username: "viewer", password })
      .expect(200);

    const cookie = response.headers["set-cookie"][0];
    expect(cookie).toContain("auth_token=");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Strict");
    expect(response.body).not.toHaveProperty("token");
  });

  test("username is not case sensitive", async () => {
    await api
      .post("/api/auth/login")
      .send({ username: " Viewer ", password })
      .expect(200);
  });

  test("wrong password and unknown user get the same message", async () => {
    const wrongPassword = await api
      .post("/api/auth/login")
      .send({ username: "viewer", password: "wrong-password" })
      .expect(401);
    const unknownUser = await api
      .post("/api/auth/login")
      .send({ username: "nobody", password })
      .expect(401);

    expect(wrongPassword.body.message).toBe("Invalid username or password");
    expect(unknownUser.body).toEqual(wrongPassword.body);
  });

  test.each([
    ["missing", undefined],
    ["an object", { $ne: "" }],
    ["a list", [password]],
  ])("fails with status code 400 if password is %s", async (_, value) => {
    const response = await api
      .post("/api/auth/login")
      .send({ username: "viewer", password: value })
      .expect(400);

    expect(response.body.errors.password).toBe("Password is required");
  });
});

describe("logged in user", () => {
  test("is returned without the password", async () => {
    const agent = await loginAs("operator");
    const response = await agent.get("/api/auth/me").expect(200);

    expect(response.body).toEqual({
      success: true,
      user: { username: "operator", role: "operator" },
    });
  });

  test("can not use the api after logout", async () => {
    const agent = await loginAs("operator");
    await agent.post("/api/auth/logout").expect(200);
    await agent.get("/api/auth/me").expect(401);
  });

  test("can not use the api after the user is deleted", async () => {
    const agent = await loginAs("viewer");
    await User.deleteOne({ username: "viewer" });
    await agent.get("/api/auth/me").expect(401);
  });

  test("new role is used without a new login", async () => {
    const agent = await loginAs("operator");
    await User.updateOne({ username: "operator" }, { role: "viewer" });
    await agent.post("/api/assets").send({}).expect(403);
  });
});

describe("when token is not valid", () => {
  const getStatusCode = async (token: string) => {
    const response = await api
      .get("/api/auth/me")
      .set("Cookie", `auth_token=${token}`);
    return response.status;
  };

  test("correct token is accepted", async () => {
    const token = jwt.sign({ id: viewerId }, JWT_SECRET);
    expect(await getStatusCode(token)).toBe(200);
  });

  test("token with another secret is rejected", async () => {
    const token = jwt.sign({ id: viewerId }, "some-other-secret");
    expect(await getStatusCode(token)).toBe(401);
  });

  test("expired token is rejected", async () => {
    const token = jwt.sign({ id: viewerId }, JWT_SECRET, { expiresIn: -1 });
    expect(await getStatusCode(token)).toBe(401);
  });

  test("token without a signature is rejected", async () => {
    const token = jwt.sign({ id: viewerId }, "", { algorithm: "none" });
    expect(await getStatusCode(token)).toBe(401);
  });

  test("text that is not a token is rejected", async () => {
    expect(await getStatusCode("abc")).toBe(401);
  });
});

describe("roles", () => {
  const requests = [
    ["get", "/api/assets"],
    ["get", "/api/assets/VEH-001"],
    ["post", "/api/assets"],
    ["put", "/api/assets/VEH-001"],
  ] as const;

  test.each(requests)("%s %s needs a login", async (method, url) => {
    const response = await api[method](url).expect(401);
    expect(response.body).toEqual({ success: false, message: "Unauthorized" });
  });

  test("viewer can read the assets", async () => {
    const agent = await loginAs("viewer");
    await agent.get("/api/assets").expect(200);
    await agent.get("/api/assets/VEH-001").expect(404);
  });

  test("viewer can not add or update an asset", async () => {
    const agent = await loginAs("viewer");
    const response = await agent.post("/api/assets").send({}).expect(403);
    expect(response.body.message).toBe("Only operator can do this");
    await agent.put("/api/assets/VEH-001").send({}).expect(403);
  });
});
