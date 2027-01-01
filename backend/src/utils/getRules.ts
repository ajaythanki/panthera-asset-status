import { ClientSession } from "mongoose";
import Rule from "../models/rule.js";
import { IRule } from "../types.js";
import { RULES } from "./config.js";

// Rule of the database is used first, if it is not there then rule of the json file
const getRules = async (session?: ClientSession): Promise<IRule[]> => {
  const savedRules = await Rule.find({}, null, { session })
    .sort({ createdAt: 1 })
    .select("-_id id field operator value status message")
    .lean();

  const fileRules = RULES.map(
    (rule) => savedRules.find(({ id }) => id === rule.id) || rule
  );
  const newRules = savedRules.filter(
    ({ id }) => !RULES.some((rule) => rule.id === id)
  );

  return [...fileRules, ...newRules];
};

export { getRules };
