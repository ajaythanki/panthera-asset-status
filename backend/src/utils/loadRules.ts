import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { IRule } from "../types.js";

const defaultRulesPath = fileURLToPath(
  new URL("../../config/rules.json", import.meta.url)
);

const fields = ["fuelPercent", "daysSinceService", "faultCodeCount"];
const operators = ["lessThan", "greaterThan"];
const statuses = ["Warning", "Critical"];

const validateRule = (rule: IRule) => {
  if (!rule?.id) throw new Error("Rule has invalid id");

  if (!fields.includes(rule.field)) {
    throw new Error(`Rule ${rule.id} has invalid field`);
  }
  if (!operators.includes(rule.operator)) {
    throw new Error(`Rule ${rule.id} has invalid operator`);
  }
  if (typeof rule.value !== "number") {
    throw new Error(`Rule ${rule.id} has invalid value`);
  }
  if (!statuses.includes(rule.status)) {
    throw new Error(`Rule ${rule.id} has invalid status`);
  }
  if (!rule.message) {
    throw new Error(`Rule ${rule.id} has invalid message`);
  }
};

const loadRules = async (rulesPath: string) => {
  try {
    const file = await readFile(rulesPath, "utf8");
    const rules: IRule[] = JSON.parse(file);

    if (!Array.isArray(rules)) {
      throw new Error("File must have a list of rules");
    }

    const ruleIds: string[] = [];
    rules.forEach((rule) => {
      validateRule(rule);

      // check if id is already used
      if (ruleIds.includes(rule.id)) {
        throw new Error(`Duplicate rule id: ${rule.id}`);
      }
      ruleIds.push(rule.id);
    });

    return rules;
  } catch (error) {
    // Server should not start with wrong rules
    const { message } = error as Error;
    throw new Error(`Failed to load rules from ${rulesPath}: ${message}`);
  }
};

export { defaultRulesPath, loadRules };
