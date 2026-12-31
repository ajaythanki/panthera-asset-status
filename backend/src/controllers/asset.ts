import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import Asset from "../models/asset.js";
import { IReading, TStatus } from "../types.js";
import { addAuditLog } from "../utils/addAuditLog.js";
import { RULES } from "../utils/config.js";
import ErrorHandler from "../utils/ErrorHandler.js";
import { getAssetStatus } from "../utils/rulesEngine.js";

// Take only the known fields, so user can not send status or any other field
const getReading = (assetId: string, body: IReading): IReading => {
  const { type, location, fuelPercent, lastServiceDate, faultCodes } = body;
  return { assetId, type, location, fuelPercent, lastServiceDate, faultCodes };
};

// Count of assets in every status, like { OK: 10, Warning: 5, Critical: 2 }
const getStatusCounts = async () => {
  const counts = { OK: 0, Warning: 0, Critical: 0 };
  const result = await Asset.aggregate<{ _id: TStatus; count: number }>([
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  result.forEach(({ _id, count }) => {
    counts[_id] = count;
  });
  return counts;
};

export const getAll = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const status = req.query.status as TStatus | undefined;
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const filter = status ? { status } : {};

    const [assets, total, counts] = await Promise.all([
      Asset.find(filter)
        .sort({ assetId: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Asset.countDocuments(filter),
      getStatusCounts(),
    ]);

    res
      .status(200)
      .json({ success: true, assets, counts, total, page, limit });
  } catch (error) {
    return next(error);
  }
};

export const getById = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const asset = await Asset.findOne({ assetId: req.params.id });
    if (!asset) {
      return next(new ErrorHandler("Asset not found", 404));
    }
    res.status(200).json({ success: true, asset });
  } catch (error) {
    return next(error);
  }
};

export const create = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const reading = getReading(req.body.assetId, req.body);

    // Save asset and audit log together, if one fails then both are not saved
    const asset = await mongoose.connection.transaction(async (session) => {
      const newAsset = new Asset({
        ...reading,
        ...getAssetStatus(reading, RULES, new Date()),
      });
      await newAsset.save({ session });
      await addAuditLog(
        null,
        newAsset.toObject(),
        req.user!.username,
        session
      );
      return newAsset;
    });

    res.status(201).json({ success: true, message: "Asset Created", asset });
  } catch (error) {
    return next(error);
  }
};

export const updateByID = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const asset = await mongoose.connection.transaction(async (session) => {
      const assetToUpdate = await Asset.findOne(
        { assetId: req.params.id },
        null,
        { session }
      );
      if (!assetToUpdate) {
        throw new ErrorHandler("Asset not found", 404);
      }
      const oldAsset = assetToUpdate.toObject();

      // Asset ID is taken from the saved asset, so it can not be changed
      const reading = getReading(assetToUpdate.assetId, req.body);
      assetToUpdate.set({
        ...reading,
        ...getAssetStatus(reading, RULES, new Date()),
      });
      await assetToUpdate.save({ session });
      await addAuditLog(
        oldAsset,
        assetToUpdate.toObject(),
        req.user!.username,
        session
      );
      return assetToUpdate;
    });

    res.status(200).json({ success: true, message: "Asset Updated", asset });
  } catch (error) {
    return next(error);
  }
};
