import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import User from "../models/user.js";
import { IUser } from "../types.js";
import { addInitialUsers } from "../utils/addInitialUsers.js";
import { closeTestDb, connectTestDb } from "./test_db.js";

const passwords = {
  admin: "admin-password",
  operator: "operator-password",
  viewer: "viewer-password",
};

beforeAll(async () => {
  await connectTestDb();
  await User.init();
});

afterAll(closeTestDb);

beforeEach(async () => {
  await User.deleteMany({});
});

describe("when user is saved", () => {
  const newUser: IUser = {
    username: "ajay",
    password: "my-password",
    role: "viewer",
  };

  test("password is hashed", async () => {
    const user = await User.create(newUser);
    expect(user.password).not.toContain("my-password");
    expect(await user.comparePassword("my-password")).toBe(true);
    expect(await user.comparePassword("other-password")).toBe(false);
  });

  test("password still works after changing the role", async () => {
    const user = await User.create(newUser);
    user.role = "operator";
    await user.save();
    expect(await user.comparePassword("my-password")).toBe(true);
  });

  test("password is not returned from the database by default", async () => {
    await User.create(newUser);
    const user = await User.findOne({ username: "ajay" });
    expect(user?.password).toBeUndefined();
  });

  test.each([
    ["short password", { password: "1234567" }],
    ["unknown role", { role: "manager" }],
    ["no username", { username: "" }],
  ])("%s is rejected", async (_, changes) => {
    await expect(
      User.create({ ...newUser, ...changes } as IUser)
    ).rejects.toThrow();
  });
});

describe("when initial users are added", () => {
  test("one user of every role is created", async () => {
    expect(await addInitialUsers(passwords)).toBe(3);

    const users = await User.find().sort({ username: 1 });
    expect(users.map((user) => user.toJSON())).toEqual([
      { username: "admin", role: "admin" },
      { username: "operator", role: "operator" },
      { username: "viewer", role: "viewer" },
    ]);
  });

  test("users that already exist are not changed", async () => {
    await addInitialUsers(passwords);
    const count = await addInitialUsers({
      admin: "new-password",
      operator: "new-password",
      viewer: "new-password",
    });

    const operator = await User.findOne({ username: "operator" }).select(
      "+password"
    );
    expect(count).toBe(0);
    expect(await operator?.comparePassword("operator-password")).toBe(true);
  });
});
