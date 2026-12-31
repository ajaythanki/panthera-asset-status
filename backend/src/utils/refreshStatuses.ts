import { isDeepStrictEqual } from "node:util";
import mongoose from "mongoose";
import Asset from "../models/asset.js";
import { IRule } from "../types.js";
import { addAuditLog } from "./addAuditLog.js";
import { getAssetStatus } from "./rulesEngine.js";

// Service can become overdue without a new reading, so check all the assets again
const refreshStatuses = async (rules: IRule[], today: Date) => {
  const assets = await Asset.find().lean();
  let updatedCount = 0;

  for (const asset of assets) {
    const { status, reasons } = getAssetStatus(asset, rules, today);
    const isSame =
      asset.status === status && isDeepStrictEqual(asset.reasons, reasons);
    if (isSame) continue;

    // updatedAt is in the filter, so a reading saved just now is not overwritten
    const isUpdated = await mongoose.connection.transaction(async (session) => {
      const result = await Asset.updateOne(
        { _id: asset._id, updatedAt: asset.updatedAt },
        { status, reasons },
        { timestamps: false, session }
      );
      if (result.modifiedCount === 0) return false;

      await addAuditLog(asset, { ...asset, status }, "system", session);
      return true;
    });
    if (isUpdated) updatedCount++;
  }

  return updatedCount;
};

export { refreshStatuses };
