import { describe, expect, test } from "vitest";
import { IReading, IRule } from "../types.js";
import { getAssetStatus } from "../utils/rulesEngine.js";
import { initialReading, initialRules } from "./test_helper.js";

const today = new Date("2026-12-30T12:00:00Z");

const getStatus = (changes: Partial<IReading>) => {
  const reading = { ...initialReading, ...changes };
  return getAssetStatus(reading, initialRules, today).status;
};

describe("when no rule is matched", () => {
  test("status is OK without any reasons", () => {
    const result = getAssetStatus(initialReading, initialRules, today);
    expect(result).toEqual({ status: "OK", reasons: [] });
  });
});

describe("fuel rules", () => {
  test("fuel of exactly 25 is OK", () => {
    expect(getStatus({ fuelPercent: 25 })).toBe("OK");
  });

  test("fuel below 25 is Warning", () => {
    expect(getStatus({ fuelPercent: 24.9 })).toBe("Warning");
  });

  test("fuel of exactly 10 is Warning", () => {
    expect(getStatus({ fuelPercent: 10 })).toBe("Warning");
  });

  test("fuel below 10 is Critical", () => {
    expect(getStatus({ fuelPercent: 9.9 })).toBe("Critical");
  });
});

describe("service rule", () => {
  test("service done 90 days ago is OK", () => {
    expect(getStatus({ lastServiceDate: "2026-10-01" })).toBe("OK");
  });

  test("service done 91 days ago is Warning", () => {
    expect(getStatus({ lastServiceDate: "2026-09-30" })).toBe("Warning");
  });
});

describe("fault code rule", () => {
  test("any fault code is Critical", () => {
    expect(getStatus({ faultCodes: ["E12"] })).toBe("Critical");
  });
});

describe("when multiple rules are matched", () => {
  const reading: IReading = {
    ...initialReading,
    fuelPercent: 20,
    faultCodes: ["E12"],
  };

  test("most serious status is used and all the reasons are returned", () => {
    const result = getAssetStatus(reading, initialRules, today);
    expect(result).toEqual({
      status: "Critical",
      reasons: [
        { ruleId: "fuel-low", status: "Warning", message: "Fuel is below 25%" },
        {
          ruleId: "has-fault-codes",
          status: "Critical",
          message: "Asset has fault codes",
        },
      ],
    });
  });

  test("order of the rules does not change the status", () => {
    const reversedRules = [...initialRules].reverse();
    const result = getAssetStatus(reading, reversedRules, today);
    expect(result.status).toBe("Critical");
  });
});

describe("when rules are changed", () => {
  test("new limit is used instead of the old one", () => {
    const newRules: IRule[] = [{ ...initialRules[1], value: 90 }];
    const result = getAssetStatus(initialReading, newRules, today);
    expect(result.status).toBe("Warning");
  });
});
