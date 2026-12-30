import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { defaultRulesPath, loadRules } from "../utils/loadRules.js";
import { initialRules } from "./test_helper.js";

let folder = "";
let rulesPath = "";

beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "rules-"));
  rulesPath = path.join(folder, "rules.json");
});

afterEach(async () => {
  await rm(folder, { recursive: true });
});

const saveRules = async (rules: unknown) => {
  await writeFile(rulesPath, JSON.stringify(rules));
};

describe("when rules file is valid", () => {
  test("rules are loaded from the given file", async () => {
    await saveRules(initialRules);
    const rules = await loadRules(rulesPath);
    expect(rules).toEqual(initialRules);
  });

  test("default file has all the four rules", async () => {
    const rules = await loadRules(defaultRulesPath);
    const ruleIds = rules.map((rule) => rule.id);
    expect(ruleIds).toEqual([
      "fuel-critical",
      "fuel-low",
      "service-overdue",
      "has-fault-codes",
    ]);
  });
});

describe("when rules file is not valid", () => {
  test.each([
    ["id", ""],
    ["field", "colour"],
    ["operator", "equals"],
    ["value", "25"],
    ["status", "OK"],
    ["message", ""],
  ])("rule with wrong %s is rejected", async (key, value) => {
    await saveRules([{ ...initialRules[0], [key]: value }]);
    await expect(loadRules(rulesPath)).rejects.toThrow(`invalid ${key}`);
  });

  test("two rules with the same id are rejected", async () => {
    await saveRules([initialRules[0], initialRules[0]]);
    await expect(loadRules(rulesPath)).rejects.toThrow(
      "Duplicate rule id: fuel-critical"
    );
  });

  test("file without a list of rules is rejected", async () => {
    await saveRules({ rules: initialRules });
    await expect(loadRules(rulesPath)).rejects.toThrow("list of rules");
  });

  test("error has the path of the file", async () => {
    await writeFile(rulesPath, "[{ wrong json");
    await expect(loadRules(rulesPath)).rejects.toThrow(rulesPath);
  });
});
