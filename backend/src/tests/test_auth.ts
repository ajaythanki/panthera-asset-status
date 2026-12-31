import supertest from "supertest";
import app from "../app.js";
import User from "../models/user.js";
import { TRole } from "../types.js";

const password = "test-password";

const createUser = async (role: TRole) => {
  return await User.create({ username: role, password, role });
};

// Agent keeps the cookie, so all of its next requests are logged in
const loginAs = async (role: TRole) => {
  const agent = supertest.agent(app);
  await agent
    .post("/api/auth/login")
    .send({ username: role, password })
    .expect(200);
  return agent;
};

export { createUser, loginAs, password };
