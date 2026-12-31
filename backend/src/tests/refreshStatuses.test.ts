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
import Asset from "../models/asset.js";
import AuditLog from "../models/auditLog.js";
import { refreshStatuses } from "../utils/refreshStatuses.js";
import { closeTestDb, connectTestDb } from "./test_db.js";
import { initialReading, initialRules } from "./test_helper.js";

// Last service of initialReading is on 2026-12-01
const dayOfService = new Date("2026-12-01T12:00:00Z");
const after91Days = new Date("2027-03-02T12:00:00Z");

beforeAll(connectTestDb);
afterAll(closeTestDb);

beforeEach(async () => {
  await Asset.deleteMany({});
  await AuditLog.deleteMany({});
  await Asset.create({ ...initialReading, status: "OK", reasons: [] });
});

describe("when days have passed after the last service", () => {
  test("status is changed without a new reading", async () => {
    const updatedCount = await refreshStatuses(initialRules, after91Days);

    const asset = await Asset.findOne({ assetId: "VEH-001" });
    expect(updatedCount).toBe(1);
    expect(asset?.status).toBe("Warning");
    expect(asset?.reasons[0].ruleId).toBe("service-overdue");
  });

  test("change is saved in the audit log with the name system", async () => {
    await refreshStatuses(initialRules, after91Days);

    const auditLogs = await AuditLog.find().lean();
    expect(auditLogs).toHaveLength(1);
    expect(auditLogs[0]).toMatchObject({
      assetId: "VEH-001",
      action: "update",
      changedBy: "system",
      changes: [{ field: "status", oldValue: "OK", newValue: "Warning" }],
    });
  });

  test("updatedAt is not changed, because no one edited the asset", async () => {
    const assetAtStart = await Asset.findOne({ assetId: "VEH-001" });
    await refreshStatuses(initialRules, after91Days);

    const assetAtEnd = await Asset.findOne({ assetId: "VEH-001" });
    expect(assetAtEnd?.updatedAt).toEqual(assetAtStart?.updatedAt);
  });
});

describe("when status is still the same", () => {
  test("asset is not updated", async () => {
    expect(await refreshStatuses(initialRules, dayOfService)).toBe(0);
  });
});

describe("when a new reading is saved during the refresh", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("status of the new reading is not overwritten", async () => {
    const oldAssets = await Asset.find().lean();
    await Asset.updateOne(
      { assetId: "VEH-001" },
      { fuelPercent: 5, status: "Critical" }
    );

    // Refresh gets the assets as they were before the new reading
    vi.spyOn(Asset, "find").mockReturnValueOnce({
      lean: async () => oldAssets,
    } as never);
    const updatedCount = await refreshStatuses(initialRules, after91Days);

    const asset = await Asset.findOne({ assetId: "VEH-001" });
    expect(updatedCount).toBe(0);
    expect(asset?.status).toBe("Critical");
    expect(await AuditLog.countDocuments()).toBe(0);
  });
});

describe("when rules are changed", () => {
  test("status is changed with the new rules", async () => {
    const newRules = [{ ...initialRules[1], value: 90 }];
    await refreshStatuses(newRules, dayOfService);

    const asset = await Asset.findOne({ assetId: "VEH-001" });
    expect(asset?.status).toBe("Warning");
  });
});
