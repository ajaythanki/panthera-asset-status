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
import Rule from "../models/rule.js";
import { updateStatuses } from "../utils/updateStatuses.js";
import { createUser, loginAs } from "./test_auth.js";
import { closeTestDb, connectTestDb } from "./test_db.js";
import { getDate, initialReading } from "./test_helper.js";

const newReading = { ...initialReading, lastServiceDate: getDate(-10) };

// Same rule as in config/rules.json, only with a new limit
const fuelLow = {
  field: "fuelPercent",
  operator: "lessThan",
  value: 30,
  status: "Warning",
  message: "Fuel is below 30%",
};

const newRule = {
  id: "service-critical",
  field: "daysSinceService",
  operator: "greaterThan",
  value: 180,
  status: "Critical",
  message: "Last service was more than 180 days ago",
};

let admin: Awaited<ReturnType<typeof loginAs>>;
let operator: Awaited<ReturnType<typeof loginAs>>;
let viewer: Awaited<ReturnType<typeof loginAs>>;

const getRule = async (id: string) => {
  const response = await viewer.get("/api/rules").expect(200);
  return response.body.rules.find((rule: { id: string }) => rule.id === id);
};

const addAsset = async (changes: object) => {
  const response = await operator
    .post("/api/assets")
    .send({ ...newReading, ...changes })
    .expect(201);
  return response.body.asset;
};

beforeAll(async () => {
  await connectTestDb();
  await Promise.all([Asset.init(), Rule.init()]);
  for (const role of ["admin", "operator", "viewer"] as const) {
    await createUser(role);
  }
  admin = await loginAs("admin");
  operator = await loginAs("operator");
  viewer = await loginAs("viewer");
});

afterAll(async () => {
  await updateStatuses();
  await closeTestDb();
});

beforeEach(async () => {
  await updateStatuses(); // wait for the check started by the last test
  await Promise.all([
    Asset.deleteMany({}),
    AuditLog.deleteMany({}),
    Rule.deleteMany({}),
  ]);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("when there are no rules in the database", () => {
  test("rules of the json file are used", async () => {
    const response = await viewer.get("/api/rules").expect(200);

    expect(response.body.rules).toHaveLength(4);
    expect(response.body.rules[1]).toEqual({
      id: "fuel-low",
      field: "fuelPercent",
      operator: "lessThan",
      value: 25,
      status: "Warning",
      message: "Fuel is below 25%",
      source: "file",
    });
    expect((await addAsset({ fuelPercent: 28 })).status).toBe("OK");
  });
});

describe("when a rule of the json file is updated", () => {
  test("rule of the database is used instead of it", async () => {
    const response = await admin
      .put("/api/rules/fuel-low")
      .send(fuelLow)
      .expect(200);

    expect(response.body.rule).toEqual({ id: "fuel-low", ...fuelLow });
    expect(await getRule("fuel-low")).toMatchObject({
      value: 30,
      source: "database",
    });
    const asset = await addAsset({ fuelPercent: 28 });
    expect(asset.status).toBe("Warning");
    expect(asset.reasons[0].message).toBe("Fuel is below 30%");
  });

  test("all the other rules of the file still work", async () => {
    await admin.put("/api/rules/fuel-low").send(fuelLow).expect(200);

    const response = await viewer.get("/api/rules").expect(200);
    expect(response.body.rules).toHaveLength(4);
    expect((await addAsset({ faultCodes: ["E1"] })).status).toBe("Critical");
  });

  test("it can be updated again", async () => {
    await admin.put("/api/rules/fuel-low").send(fuelLow).expect(200);
    await admin
      .put("/api/rules/fuel-low")
      .send({ ...fuelLow, value: 40 })
      .expect(200);

    expect((await getRule("fuel-low")).value).toBe(40);
    expect(await Rule.countDocuments()).toBe(1);
  });

  test("status of the old assets is checked again", async () => {
    await addAsset({ fuelPercent: 28 });
    await admin.put("/api/rules/fuel-low").send(fuelLow).expect(200);

    await vi.waitFor(async () => {
      const asset = await Asset.findOne({ assetId: "VEH-001" });
      expect(asset?.status).toBe("Warning");
    });
  });

  test("updated asset also uses the new rule", async () => {
    await admin.put("/api/rules/fuel-low").send(fuelLow).expect(200);
    await addAsset({ fuelPercent: 80 });

    const response = await operator
      .put("/api/assets/VEH-001")
      .send({ ...newReading, fuelPercent: 28 })
      .expect(200);
    expect(response.body.asset.status).toBe("Warning");
  });

  test("unknown rule returns 404", async () => {
    await admin.put("/api/rules/unknown").send(fuelLow).expect(404);
    expect(await Rule.countDocuments()).toBe(0);
  });
});

describe("when a new rule is added", () => {
  test("it is used with the rules of the file", async () => {
    const response = await admin.post("/api/rules").send(newRule).expect(201);

    expect(response.body.rule).toEqual(newRule);
    const asset = await addAsset({ lastServiceDate: getDate(-200) });
    expect(asset.status).toBe("Critical");
    expect(asset.reasons.map((reason: { ruleId: string }) => reason.ruleId))
      .toEqual(["service-overdue", "service-critical"]);
  });

  test("id that is already used is rejected", async () => {
    await admin.post("/api/rules").send(newRule).expect(201);
    await admin.post("/api/rules").send(newRule).expect(409);
    // this one is only in the json file
    await admin
      .post("/api/rules")
      .send({ id: "fuel-low", ...fuelLow })
      .expect(409);
    expect(await Rule.countDocuments()).toBe(1);
  });

  test.each([
    ["id", "two words"],
    ["id", undefined],
    ["field", "colour"],
    ["operator", "equals"],
    ["value", "abc"],
    ["value", [5]],
    ["value", -1],
    ["status", "OK"],
    ["message", " "],
    ["message", ["text"]],
  ])("rule with wrong %s (%s) is rejected", async (key, value) => {
    const response = await admin
      .post("/api/rules")
      .send({ ...newRule, [key]: value })
      .expect(400);

    expect(response.body.errors).toHaveProperty(key);
    expect(await Rule.countDocuments()).toBe(0);
  });
});

describe("when two requests are sent at the same time", () => {
  test("old value in the audit log is correct for both updates", async () => {
    await Promise.all(
      [30, 40].map((value) =>
        admin
          .put("/api/rules/fuel-low")
          .send({ ...fuelLow, value })
          .expect(200)
      )
    );

    const auditLogs = await AuditLog.find({ ruleId: "fuel-low" }).lean();
    const values = auditLogs.map(
      ({ changes }) => changes.find(({ field }) => field === "value")!
    );
    const first = values.find(({ oldValue }) => oldValue === 25);
    const second = values.find(({ oldValue }) => oldValue !== 25);
    expect(values).toHaveLength(2);
    expect(second?.oldValue).toBe(first?.newValue);
    expect((await getRule("fuel-low")).value).toBe(second?.newValue);
  });

  test("new rule is added only once", async () => {
    const responses = await Promise.all([
      admin.post("/api/rules").send(newRule),
      admin.post("/api/rules").send(newRule),
    ]);

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
    expect(await AuditLog.countDocuments({ action: "create" })).toBe(1);
  });
});

describe("roles", () => {
  test("only admin can add or update a rule", async () => {
    for (const user of [operator, viewer]) {
      await user.post("/api/rules").send(newRule).expect(403);
      await user.put("/api/rules/fuel-low").send(fuelLow).expect(403);
    }
    expect(await Rule.countDocuments()).toBe(0);
  });

  test("login is needed", async () => {
    await supertest(app).get("/api/rules").expect(401);
    await supertest(app).post("/api/rules").send(newRule).expect(401);
    await supertest(app).put("/api/rules/fuel-low").send(fuelLow).expect(401);
  });

  test("admin can also add and update assets", async () => {
    await admin.post("/api/assets").send(newReading).expect(201);
    await admin.put("/api/assets/VEH-001").send(newReading).expect(200);
  });
});

describe("audit log of the rules", () => {
  test("old and new values of an updated rule are saved", async () => {
    await admin.put("/api/rules/fuel-low").send(fuelLow).expect(200);

    const response = await viewer.get("/api/audit-logs").expect(200);
    expect(response.body.auditLogs).toHaveLength(1);
    expect(response.body.auditLogs[0]).toMatchObject({
      ruleId: "fuel-low",
      action: "update",
      changedBy: "admin",
      changes: [
        { field: "value", oldValue: 25, newValue: 30 },
        {
          field: "message",
          oldValue: "Fuel is below 25%",
          newValue: "Fuel is below 30%",
        },
      ],
    });
  });

  test("new rule is saved in the audit log", async () => {
    await admin.post("/api/rules").send(newRule).expect(201);

    const [auditLog] = await AuditLog.find().lean();
    expect(auditLog).toMatchObject({
      ruleId: "service-critical",
      action: "create",
      changedBy: "admin",
    });
    expect(auditLog.changes).toHaveLength(5);
  });

  test("rule is not saved if audit log can not be saved", async () => {
    vi.spyOn(AuditLog.prototype, "save").mockRejectedValue(new Error("db"));
    await admin.put("/api/rules/fuel-low").send(fuelLow).expect(500);
    await admin.post("/api/rules").send(newRule).expect(500);

    expect(await Rule.countDocuments()).toBe(0);
  });
});
