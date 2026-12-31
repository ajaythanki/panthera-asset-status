import { isDeepStrictEqual } from "node:util";
import { ClientSession } from "mongoose";
import AuditLog from "../models/auditLog.js";
import { IAsset, IAuditLog } from "../types.js";

// reasons are not here, because they always come from these values and the rules
const fields = [
  "type",
  "location",
  "fuelPercent",
  "lastServiceDate",
  "faultCodes",
  "status",
] as const;

const getChanges = (oldAsset: IAsset | null, newAsset: IAsset) => {
  const changes: IAuditLog["changes"] = [];

  fields.forEach((field) => {
    const oldValue = oldAsset?.[field];
    const newValue = newAsset[field];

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
  const changes = getChanges(oldAsset, newAsset);
  if (changes.length === 0) return;

  const auditLog = new AuditLog({
    assetId: newAsset.assetId,
    action: oldAsset ? "update" : "create",
    changedBy,
    changes,
  });
  await auditLog.save({ session });
};

export { addAuditLog };
