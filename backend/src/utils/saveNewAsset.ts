import mongoose from "mongoose";
import Asset from "../models/asset.js";
import { IReading } from "../types.js";
import { addAuditLog } from "./addAuditLog.js";
import { RULES } from "./config.js";
import { getAssetStatus } from "./rulesEngine.js";

// Save asset and audit log together, if one fails then both are not saved
const saveNewAsset = async (reading: IReading, changedBy: string) => {
  return await mongoose.connection.transaction(async (session) => {
    const newAsset = new Asset({
      ...reading,
      ...getAssetStatus(reading, RULES, new Date()),
    });
    await newAsset.save({ session });
    await addAuditLog(null, newAsset.toObject(), changedBy, session);
    return newAsset;
  });
};

export { saveNewAsset };
