import mongoose from "mongoose";
import Asset from "../models/asset.js";
import { IReading } from "../types.js";
import { addAuditLog } from "./addAuditLog.js";
import { getRules } from "./getRules.js";
import { getAssetStatus } from "./rulesEngine.js";

// Save asset and audit log together, if one fails then both are not saved
const saveNewAsset = async (reading: IReading, changedBy: string) => {
  const rules = await getRules();

  return await mongoose.connection.transaction(async (session) => {
    const newAsset = new Asset({
      ...reading,
      ...getAssetStatus(reading, rules, new Date()),
    });
    await newAsset.save({ session });
    await addAuditLog(null, newAsset.toObject(), changedBy, session);
    return newAsset;
  });
};

export { saveNewAsset };
