import supertest from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import Asset from "../models/asset.js";
import { createUser, loginAs } from "./test_auth.js";
import { closeTestDb, connectTestDb } from "./test_db.js";
import { getDate, initialReading } from "./test_helper.js";

let api: ReturnType<typeof supertest.agent>;

// Real date is used by the API, so service date has to be a recent one
const newReading = { ...initialReading, lastServiceDate: getDate(-10) };

const criticalReading = {
  ...newReading,
  assetId: "GEN-001",
  type: "generator",
  fuelPercent: 5,
};

beforeAll(async () => {
  await connectTestDb();
  await Asset.init(); // wait for the unique index

  // only operator can add and update assets
  await createUser("operator");
  api = await loginAs("operator");
});

afterAll(closeTestDb);

beforeEach(async () => {
  await Asset.deleteMany({});
});

describe("addition of a new asset", () => {
  test("succeeds with valid data and status is added", async () => {
    const response = await api
      .post("/api/assets")
      .send(criticalReading)
      .expect(201)
      .expect("Content-Type", /application\/json/);

    expect(response.body.success).toBe(true);
    expect(response.body.asset).toMatchObject({
      ...criticalReading,
      status: "Critical",
      reasons: [{ ruleId: "fuel-critical" }, { ruleId: "fuel-low" }],
    });

    const assets = await Asset.find();
    expect(assets).toHaveLength(1);
    expect(assets[0].status).toBe("Critical");
  });

  test("fails with status code 400 if data is invalid", async () => {
    const response = await api
      .post("/api/assets")
      .send({ ...newReading, fuelPercent: 150, type: "drone" })
      .expect(400);

    expect(response.body).toEqual({
      success: false,
      message: "Validation failed",
      errors: {
        fuelPercent: "Fuel must be between 0 and 100",
        type: "Invalid asset type",
      },
    });
    expect(await Asset.countDocuments()).toBe(0);
  });

  test("fails with status code 409 if asset id already exists", async () => {
    await api.post("/api/assets").send(newReading).expect(201);
    const response = await api.post("/api/assets").send(newReading).expect(409);

    expect(response.body.message).toBe("Duplicate assetId entered");
    expect(await Asset.countDocuments()).toBe(1);
  });

  test("status sent by the user is ignored", async () => {
    const response = await api
      .post("/api/assets")
      .send({ ...criticalReading, status: "OK", reasons: [] })
      .expect(201);

    expect(response.body.asset.status).toBe("Critical");
  });

  test("fails with status code 400 if json is broken", async () => {
    const response = await api
      .post("/api/assets")
      .set("Content-Type", "application/json")
      .send("{ wrong json")
      .expect(400);

    expect(response.body.success).toBe(false);
  });
});

describe("when there are some assets saved", () => {
  beforeEach(async () => {
    await api.post("/api/assets").send(newReading).expect(201);
    await api.post("/api/assets").send(criticalReading).expect(201);
    await api
      .post("/api/assets")
      .send({ ...newReading, assetId: "RAD-001", type: "radio" })
      .expect(201);
  });

  test("all assets are returned in order of asset id", async () => {
    const response = await api.get("/api/assets").expect(200);
    const assetIds = response.body.assets.map(
      (asset: { assetId: string }) => asset.assetId
    );

    expect(assetIds).toEqual(["GEN-001", "RAD-001", "VEH-001"]);
    expect(response.body.total).toBe(3);
  });

  test("assets can be filtered by status", async () => {
    const response = await api.get("/api/assets?status=Critical").expect(200);

    expect(response.body.assets).toHaveLength(1);
    expect(response.body.assets[0].assetId).toBe("GEN-001");
    expect(response.body.total).toBe(1);
  });

  test("assets can be filtered by type", async () => {
    const response = await api.get("/api/assets?type=radio").expect(200);

    expect(response.body.assets).toHaveLength(1);
    expect(response.body.assets[0].assetId).toBe("RAD-001");
    expect(response.body.total).toBe(1);
  });

  test.each([
    ["generator", 1],
    ["vehicle", 0],
  ])("type %s can be used together with status", async (type, total) => {
    const response = await api
      .get(`/api/assets?type=${type}&status=Critical`)
      .expect(200);
    expect(response.body.total).toBe(total);
  });

  test("count of every status is returned, also when list is filtered", async () => {
    const response = await api.get("/api/assets?status=Critical").expect(200);
    expect(response.body.counts).toEqual({ OK: 2, Warning: 0, Critical: 1 });
  });

  test("only one page is returned with the total of all pages", async () => {
    const response = await api.get("/api/assets?page=2&limit=2").expect(200);

    expect(response.body.assets).toHaveLength(1);
    expect(response.body.assets[0].assetId).toBe("VEH-001");
    expect(response.body).toMatchObject({ total: 3, page: 2, limit: 2 });
  });

  test.each([
    ["status", "status=Broken", "Invalid status"],
    ["type", "type=plane", "Invalid asset type"],
    ["page", "page=0", "Page must be 1 or more"],
    ["limit", "limit=500", "Limit must be between 1 and 100"],
  ])("fails with status code 400 if %s is wrong", async (key, query, message) => {
    const response = await api.get(`/api/assets?${query}`).expect(400);
    expect(response.body.errors).toEqual({ [key]: message });
  });

  test("single asset is returned by its asset id", async () => {
    const response = await api.get("/api/assets/GEN-001").expect(200);
    expect(response.body.asset).toMatchObject(criticalReading);
  });

  test("database fields are not returned", async () => {
    const response = await api.get("/api/assets/GEN-001").expect(200);
    expect(response.body.asset).not.toHaveProperty("_id");
    expect(response.body.asset).not.toHaveProperty("__v");
  });

  test("fails with status code 404 if asset does not exist", async () => {
    const response = await api.get("/api/assets/VEH-999").expect(404);
    expect(response.body).toEqual({
      success: false,
      message: "Asset not found",
    });
  });

  test("asset is updated and its status is changed", async () => {
    const response = await api
      .put("/api/assets/GEN-001")
      .send({ ...criticalReading, fuelPercent: 60 })
      .expect(200);

    expect(response.body.asset).toMatchObject({
      fuelPercent: 60,
      status: "OK",
      reasons: [],
    });
    const asset = await Asset.findOne({ assetId: "GEN-001" });
    expect(asset?.status).toBe("OK");
  });

  test("asset id is not changed by an update", async () => {
    await api
      .put("/api/assets/GEN-001")
      .send({ ...criticalReading, assetId: "GEN-002" })
      .expect(200);

    expect(await Asset.countDocuments({ assetId: "GEN-001" })).toBe(1);
    expect(await Asset.countDocuments({ assetId: "GEN-002" })).toBe(0);
  });

  test("update fails with status code 400 if data is invalid", async () => {
    const response = await api
      .put("/api/assets/GEN-001")
      .send({ ...criticalReading, fuelPercent: -5 })
      .expect(400);

    expect(response.body.errors).toEqual({
      fuelPercent: "Fuel must be between 0 and 100",
    });
    const asset = await Asset.findOne({ assetId: "GEN-001" });
    expect(asset?.fuelPercent).toBe(5);
  });

  test("update fails with status code 404 if asset does not exist", async () => {
    await api.put("/api/assets/VEH-999").send(newReading).expect(404);
    expect(await Asset.countDocuments()).toBe(3);
  });
});

describe("when something is wrong with the request or server", () => {
  test("unknown endpoint returns status code 404", async () => {
    const response = await api.get("/api/unknown").expect(404);
    expect(response.body).toEqual({
      success: false,
      message: "Unknown endpoint",
    });
  });

  test("security headers are added to the response", async () => {
    const response = await api.get("/api/assets").expect(200);
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers).not.toHaveProperty("x-powered-by");
  });
});
