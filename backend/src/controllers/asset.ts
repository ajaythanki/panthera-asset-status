import { NextFunction, Request, Response } from "express";
import Asset from "../models/asset.js";
import { IReading, TStatus } from "../types.js";
import { RULES } from "../utils/config.js";
import ErrorHandler from "../utils/ErrorHandler.js";
import { getAssetStatus } from "../utils/rulesEngine.js";

// Take only the known fields, so user can not send status or any other field
const getReading = (assetId: string, body: IReading): IReading => {
  const { type, location, fuelPercent, lastServiceDate, faultCodes } = body;
  return { assetId, type, location, fuelPercent, lastServiceDate, faultCodes };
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

    const [assets, total] = await Promise.all([
      Asset.find(filter)
        .sort({ assetId: 1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Asset.countDocuments(filter),
    ]);

    res.status(200).json({ success: true, assets, total, page, limit });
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
    const asset = await Asset.create({
      ...reading,
      ...getAssetStatus(reading, RULES, new Date()),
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
    const asset = await Asset.findOne({ assetId: req.params.id });
    if (!asset) {
      return next(new ErrorHandler("Asset not found", 404));
    }

    // Asset ID is taken from the saved asset, so it can not be changed
    const reading = getReading(asset.assetId, req.body);
    asset.set({ ...reading, ...getAssetStatus(reading, RULES, new Date()) });
    await asset.save();

    res.status(200).json({ success: true, message: "Asset Updated", asset });
  } catch (error) {
    return next(error);
  }
};
