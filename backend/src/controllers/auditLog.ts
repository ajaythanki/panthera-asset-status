import { NextFunction, Request, Response } from "express";
import AuditLog from "../models/auditLog.js";

export const getAll = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const assetId = req.query.assetId as string | undefined;
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const filter = assetId ? { assetId } : {};

    const [auditLogs, total] = await Promise.all([
      AuditLog.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      AuditLog.countDocuments(filter),
    ]);

    res.status(200).json({ success: true, auditLogs, total, page, limit });
  } catch (error) {
    return next(error);
  }
};
