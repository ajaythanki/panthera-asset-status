import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import Asset from "../models/asset.js";
import AuditLog from "../models/auditLog.js";
import { TStatus } from "../types.js";
import { addSampleAssets } from "../utils/addSampleAssets.js";
import { RULES } from "../utils/config.js";
import { getAssetStatus } from "../utils/rulesEngine.js";
import { getSampleAssets } from "../utils/sampleAssets.js";
import { closeTestDb, connectTestDb } from "./test_db.js";
import { getDate } from "./test_helper.js";

const today = new Date("2027-01-02T10:00:00Z");

describe("when sample assets are created", () => {
  const sampleAssets = getSampleAssets(today);

  test("there are 50 assets with different ids and locations", () => {
    const assetIds = sampleAssets.map((asset) => asset.assetId);
    const locations = sampleAssets.map((asset) => JSON.stringify(asset.location));
    expect(new Set(assetIds).size).toBe(50);
    expect(new Set(locations).size).toBe(50);
  });

  test.each(["vehicle", "generator", "radio"])(
    "%s has assets in every status",
    (type) => {
      const statuses = new Set<TStatus>();
      sampleAssets
        .filter((asset) => asset.type === type)
        .forEach((asset) => {
          statuses.add(getAssetStatus(asset, RULES, today).status);
        });
      expect([...statuses].sort()).toEqual(["Critical", "OK", "Warning"]);
    }
  );

  test("every rule is matched by at least one asset", () => {
    const matchedRules = new Set<string>();
    sampleAssets.forEach((asset) => {
      const { reasons } = getAssetStatus(asset, RULES, today);
      reasons.forEach((reason) => matchedRules.add(reason.ruleId));
    });
    expect(matchedRules.size).toBe(RULES.length);
  });

  test("statuses are the same on any other day", () => {
    const getStatuses = (date: Date) =>
      getSampleAssets(date).map(
        (asset) => getAssetStatus(asset, RULES, date).status
      );
    expect(getStatuses(new Date("2028-03-15T23:59:00Z"))).toEqual(
      getStatuses(today)
    );
  });
});

describe("when sample assets are added to the database", () => {
  beforeAll(async () => {
    await connectTestDb();
    await Asset.init();
  });

  afterAll(closeTestDb);

  beforeEach(async () => {
    await Asset.deleteMany({});
    await AuditLog.deleteMany({});
  });

  test("all of them are saved with status and audit log", async () => {
    expect(await addSampleAssets()).toBe(50);

    expect(await Asset.countDocuments()).toBe(50);
    expect(await Asset.countDocuments({ status: "Critical" })).toBeGreaterThan(0);
    expect(
      await AuditLog.countDocuments({ action: "create", changedBy: "system" })
    ).toBe(50);
  });

  test("nothing is added or changed on the second run", async () => {
    await addSampleAssets();
    await Asset.updateOne({ assetId: "VEH-001" }, { fuelPercent: 33 });

    expect(await addSampleAssets()).toBe(0);

    const asset = await Asset.findOne({ assetId: "VEH-001" });
    expect(asset?.fuelPercent).toBe(33);
    expect(await Asset.countDocuments()).toBe(50);
    expect(await AuditLog.countDocuments()).toBe(50);
  });

  // Same checks as POST /api/assets, because it is not used here
  test("saved values are valid", async () => {
    await addSampleAssets();
    const assets = await Asset.find();
    expect(assets).toHaveLength(50);

    assets.forEach((asset) => {
      expect(asset.fuelPercent).toBeGreaterThanOrEqual(0);
      expect(asset.fuelPercent).toBeLessThanOrEqual(100);
      expect(Math.abs(asset.location.latitude)).toBeLessThanOrEqual(90);
      expect(Math.abs(asset.location.longitude)).toBeLessThanOrEqual(180);
      expect(asset.lastServiceDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(asset.lastServiceDate <= getDate(0)).toBe(true);
    });
  });
});
