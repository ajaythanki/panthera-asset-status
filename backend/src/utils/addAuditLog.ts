import { isDeepStrictEqual } from "node:util";
import { ClientSession } from "mongoose";
import AuditLog from "../models/auditLog.js";
import { IAsset, IAuditLog, IRule } from "../types.js";

// reasons are not here, because they always come from these values and the rules
const assetFields = [
  "type",
  "location",
  "fuelPercent",
  "lastServiceDate",
  "faultCodes",
  "status",
] as const;

const ruleFields = ["field", "operator", "value", "status", "message"] as const;

// Works for both assets and rules, oldData is null if it is new
const getChanges = <T>(
  fields: readonly (keyof T & string)[],
  oldData: T | null,
  newData: T
) => {
  const changes: IAuditLog["changes"] = [];

  fields.forEach((field) => {
    const oldValue = oldData?.[field];
    const newValue = newData[field];

    if (!isDeepStrictEqual(oldValue, newValue)) {
      changes.push({ field, oldValue, newValue });
    }
  });

  return changes;
};

// session is needed, so asset and audit log are saved together or not at all
const addAuditLog = async (
  oldAsset: IAsset | null, // null for a new asset
  newAsset: IAsset,
  changedBy: string,
  session: ClientSession
) => {
  const changes = getChanges(assetFields, oldAsset, newAsset);
  if (changes.length === 0) return;

  const auditLog = new AuditLog({
    assetId: newAsset.assetId,
    action: oldAsset ? "update" : "create",
    changedBy,
    changes,
  });
  await auditLog.save({ session });
};

const addRuleAuditLog = async (
  oldRule: IRule | null, // null for a new rule
  newRule: IRule,
  changedBy: string,
  session: ClientSession
) => {
  const changes = getChanges(ruleFields, oldRule, newRule);
  if (changes.length === 0) return;

  const auditLog = new AuditLog({
    ruleId: newRule.id,
    action: oldRule ? "update" : "create",
    changedBy,
    changes,
  });
  await auditLog.save({ session });
};

export { addAuditLog, addRuleAuditLog };
