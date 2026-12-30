import { Request } from "express";
import { validationResult } from "express-validator";
import { describe, expect, test } from "vitest";
import { validateReading } from "../utils/validator.js";
import { initialReading } from "./test_helper.js";

const getErrors = async (changes: object) => {
  const req = { body: { ...initialReading, ...changes } } as Request;
  for (const validation of validateReading) {
    await validation.run(req);
  }
  return validationResult(req)
    .array()
    .map((error) => error.msg);
};

const getDate = (daysFromToday: number) => {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return date.toISOString().slice(0, 10);
};

describe("validation of a reading", () => {
  test("valid reading has no errors", async () => {
    expect(await getErrors({})).toEqual([]);
  });

  test("fuel of 0 and 100 is allowed", async () => {
    expect(await getErrors({ fuelPercent: 0 })).toEqual([]);
    expect(await getErrors({ fuelPercent: 100 })).toEqual([]);
  });

  test("every missing field has a proper message", async () => {
    const errors = await getErrors({
      assetId: undefined,
      type: undefined,
      location: undefined,
      fuelPercent: undefined,
      lastServiceDate: undefined,
      faultCodes: undefined,
    });
    expect(errors).not.toContain("Invalid value");
    expect(errors).toContain("Asset ID is required");
  });

  test.each([
    ["empty asset id", { assetId: "  " }, "Asset ID is required"],
    ["unknown type", { type: "drone" }, "Invalid asset type"],
    ["wrong latitude", { location: { latitude: 91, longitude: 0 } }, "Invalid latitude"],
    ["wrong longitude", { location: { latitude: 0, longitude: 181 } }, "Invalid longitude"],
    ["fuel below 0", { fuelPercent: -1 }, "Fuel must be between 0 and 100"],
    ["fuel above 100", { fuelPercent: 101 }, "Fuel must be between 0 and 100"],
    ["date that does not exist", { lastServiceDate: "2026-02-30" }, "Invalid service date"],
    ["service date in the future", { lastServiceDate: getDate(5) }, "Service date can not be in the future"],
    ["fault codes without a list", { faultCodes: "E12" }, "Fault codes must be a list"],
    ["empty fault code", { faultCodes: ["E12", " "] }, "Fault code can not be empty"],
  ])("%s is rejected", async (_, changes, message) => {
    expect(await getErrors(changes)).toContain(message);
  });
});
