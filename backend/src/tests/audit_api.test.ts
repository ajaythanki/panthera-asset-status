import mongoose from "mongoose";
import supertest from "supertest";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from "vitest";
import app from "../app.js";
import Asset from "../models/asset.js";
import AuditLog from "../models/auditLog.js";
import { addAuditLog } from "../utils/addAuditLog.js";
import { createUser, loginAs } from "./test_auth.js";
import { closeTestDb, connectTestDb } from "./test_db.js";
import { getDate, initialReading } from "./test_helper.js";

const newReading = { ...initialReading, lastServiceDate: getDate(-10) };

let operator: Awaited<ReturnType<typeof loginAs>>;
let viewer: Awaited<ReturnType<typeof loginAs>>;

const auditLogsInDb = async () => {
  return await AuditLog.find().sort({ createdAt: 1, _id: 1 }).lean();
};

beforeAll(async () => {
  await connectTestDb();
  await Asset.init();
  await createUser("operator");
  await createUser("viewer");
  operator = await loginAs("operator");
  viewer = await loginAs("viewer");
});

afterAll(closeTestDb);

beforeEach(async () => {
  await Asset.deleteMany({});
  await AuditLog.deleteMany({});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("when an asset is added", () => {
  test("user, time and all the values are saved in the audit log", async () => {
    const startTime = Date.now();
    await operator.post("/api/assets").send(newReading).expect(201);

    const auditLogs = await auditLogsInDb();
    expect(auditLogs).toHaveLength(1);
    expect(auditLogs[0]).toMatchObject({
      assetId: "VEH-001",
      action: "create",
      changedBy: "operator",
    });
    expect(auditLogs[0].createdAt.getTime()).toBeGreaterThanOrEqual(startTime);
    expect(auditLogs[0].changes).toContainEqual({
      field: "fuelPercent",
      newValue: 80,
    });
    expect(auditLogs[0].changes.map((change) => change.field)).toEqual([
      "type",
      "location",
      "fuelPercent",
      "lastServiceDate",
      "faultCodes",
      "status",
    ]);
  });

  test("nothing is added to the audit log if it fails", async () => {
    await operator.post("/api/assets").send(newReading).expect(201);
    await operator.post("/api/assets").send(newReading).expect(409);
    await operator.post("/api/assets").send({}).expect(400);
    await viewer.post("/api/assets").send(newReading).expect(403);

    expect(await auditLogsInDb()).toHaveLength(1);
  });
});

describe("when an asset is updated", () => {
  beforeEach(async () => {
    await operator.post("/api/assets").send(newReading).expect(201);
  });

  test("only the changed fields are saved with old and new values", async () => {
    await operator
      .put("/api/assets/VEH-001")
      .send({ ...newReading, fuelPercent: 5 })
      .expect(200);

    const auditLogs = await auditLogsInDb();
    expect(auditLogs).toHaveLength(2);
    expect(auditLogs[1]).toMatchObject({
      assetId: "VEH-001",
      action: "update",
      changedBy: "operator",
    });
    expect(auditLogs[1].changes).toEqual([
      { field: "fuelPercent", oldValue: 80, newValue: 5 },
      { field: "status", oldValue: "OK", newValue: "Critical" },
    ]);
  });

  test("nothing is added if all the values are the same", async () => {
    const { latitude, longitude } = newReading.location;
    await operator
      .put("/api/assets/VEH-001")
      .send({ ...newReading, location: { latitude, longitude, height: 5 } })
      .expect(200);

    expect(await auditLogsInDb()).toHaveLength(1);
  });

  test("user can not send another name in changedBy", async () => {
    await operator
      .put("/api/assets/VEH-001")
      .send({ ...newReading, fuelPercent: 50, changedBy: "viewer" })
      .expect(200);

    expect((await auditLogsInDb())[1].changedBy).toBe("operator");
  });

  test("old value is correct if another user has just updated it", async () => {
    const originalSave = Asset.prototype.save;

    // Fuel is changed to 60 by another request, just before this one is saved
    vi.spyOn(Asset.prototype, "save").mockImplementationOnce(async function (
      this: InstanceType<typeof Asset>,
      options
    ) {
      await Asset.updateOne({ assetId: "VEH-001" }, { fuelPercent: 60 });
      return await originalSave.call(this, options);
    });
    await operator
      .put("/api/assets/VEH-001")
      .send({ ...newReading, fuelPercent: 50 })
      .expect(200);

    expect((await auditLogsInDb())[1].changes).toEqual([
      { field: "fuelPercent", oldValue: 60, newValue: 50 },
    ]);
  });
});

describe("when audit log can not be saved", () => {
  const failAuditLog = () => {
    vi.spyOn(AuditLog.prototype, "save").mockRejectedValue(new Error("db"));
  };

  test("new asset is also not saved", async () => {
    failAuditLog();
    await operator.post("/api/assets").send(newReading).expect(500);
    expect(await Asset.countDocuments()).toBe(0);
  });

  test("old asset is not changed", async () => {
    await operator.post("/api/assets").send(newReading).expect(201);
    failAuditLog();
    await operator
      .put("/api/assets/VEH-001")
      .send({ ...newReading, fuelPercent: 5 })
      .expect(500);

    const asset = await Asset.findOne({ assetId: "VEH-001" });
    expect(asset?.fuelPercent).toBe(80);
  });
});

describe("when asset can not be saved", () => {
  test("audit log is also not saved", async () => {
    const asset = new Asset({ ...newReading, status: "OK" }).toObject();
    const saveAsset = mongoose.connection.transaction(async (session) => {
      await addAuditLog(null, asset, "operator", session);
      throw new Error("asset is not saved");
    });

    await expect(saveAsset).rejects.toThrow("asset is not saved");
    expect(await auditLogsInDb()).toHaveLength(0);
  });
});

describe("viewing the audit log", () => {
  beforeEach(async () => {
    await operator.post("/api/assets").send(newReading).expect(201);
    await operator
      .post("/api/assets")
      .send({ ...newReading, assetId: "VEH-002" })
      .expect(201);
    await operator
      .put("/api/assets/VEH-001")
      .send({ ...newReading, fuelPercent: 20 })
      .expect(200);
  });

  test("newest change is returned first", async () => {
    const response = await viewer.get("/api/audit-logs").expect(200);

    expect(response.body).toMatchObject({
      success: true,
      total: 3,
      page: 1,
      limit: 20,
    });
    const [auditLog] = response.body.auditLogs;
    expect(auditLog).toMatchObject({ assetId: "VEH-001", action: "update" });
    expect(auditLog.id).toEqual(expect.any(String));
    expect(auditLog).not.toHaveProperty("_id");
  });

  test("changes of only one asset can be returned", async () => {
    const response = await viewer
      .get("/api/audit-logs?assetId=VEH-002")
      .expect(200);

    expect(response.body.total).toBe(1);
    expect(response.body.auditLogs[0].assetId).toBe("VEH-002");
  });

  test("only one page is returned", async () => {
    const response = await viewer
      .get("/api/audit-logs?page=2&limit=2")
      .expect(200);

    expect(response.body.auditLogs).toHaveLength(1);
    expect(response.body.auditLogs[0].action).toBe("create");
    await viewer.get("/api/audit-logs?limit=500").expect(400);
  });

  test("login is needed", async () => {
    await supertest(app).get("/api/audit-logs").expect(401);
  });

  test("audit log can not be added, changed or deleted by anyone", async () => {
    const [{ _id }] = await auditLogsInDb();
    await operator.post("/api/audit-logs").send({}).expect(404);
    await operator.put(`/api/audit-logs/${_id}`).send({}).expect(404);
    await operator.delete(`/api/audit-logs/${_id}`).expect(404);
    expect(await auditLogsInDb()).toHaveLength(3);
  });
});
