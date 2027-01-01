import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import Rule from "../models/rule.js";
import { IRule } from "../types.js";
import { addRuleAuditLog } from "../utils/addAuditLog.js";
import ErrorHandler from "../utils/ErrorHandler.js";
import { getRules } from "../utils/getRules.js";
import { updateStatuses } from "../utils/updateStatuses.js";

// Take only the known fields, so user can not send any other field
const getRule = (id: string, body: IRule): IRule => {
  const { field, operator, value, status, message } = body;
  return { id, field, operator, value, status, message };
};

export const getAll = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const [rules, savedIds] = await Promise.all([
      getRules(),
      Rule.distinct("id"),
    ]);

    // source shows where the rule comes from
    const rulesWithSource = rules.map((rule) => ({
      ...rule,
      source: savedIds.includes(rule.id) ? "database" : "file",
    }));
    res.status(200).json({ success: true, rules: rulesWithSource });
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
    const rule = getRule(req.body.id, req.body);

    // Save rule and audit log together, if one fails then both are not saved
    await mongoose.connection.transaction(async (session) => {
      const rules = await getRules(session);
      if (rules.some(({ id }) => id === rule.id)) {
        throw new ErrorHandler("Rule ID is already used", 409);
      }
      await new Rule(rule).save({ session });
      await addRuleAuditLog(null, rule, req.user!.username, session);
    });

    // Not awaited, because it can take a minute for 10,000 assets
    updateStatuses();

    res.status(201).json({ success: true, message: "Rule Created", rule });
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
    const rule = getRule(req.params.id, req.body);

    await mongoose.connection.transaction(async (session) => {
      const rules = await getRules(session);
      const oldRule = rules.find(({ id }) => id === rule.id);
      if (!oldRule) {
        throw new ErrorHandler("Rule not found", 404);
      }

      // Rule of the json file is not in the database, so it is added on the first update
      await Rule.updateOne(
        { id: rule.id },
        { $set: { ...rule } },
        { upsert: true, runValidators: true, session }
      );
      await addRuleAuditLog(oldRule, rule, req.user!.username, session);
    });

    updateStatuses();

    res.status(200).json({ success: true, message: "Rule Updated", rule });
  } catch (error) {
    return next(error);
  }
};
