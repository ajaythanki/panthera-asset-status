import { IAssetStatus, IReading, IRule, TStatus } from "../types.js";

const oneDay = 24 * 60 * 60 * 1000; // hours * minutes * seconds * milliseconds

const getDaysSinceService = (lastServiceDate: string, today: Date) => {
  const difference = today.getTime() - new Date(lastServiceDate).getTime();
  return Math.floor(difference / oneDay);
};

const isRuleMatched = (rule: IRule, reading: IReading, today: Date) => {
  // Get all the values that a rule can check
  const values = {
    fuelPercent: reading.fuelPercent,
    daysSinceService: getDaysSinceService(reading.lastServiceDate, today),
    faultCodeCount: reading.faultCodes.length,
  };
  const value = values[rule.field];

  return rule.operator === "lessThan" ? value < rule.value : value > rule.value;
};

// today is passed from outside, so tests can use a fixed date
const getAssetStatus = (
  reading: IReading,
  rules: IRule[],
  today: Date
): IAssetStatus => {
  const matchedRules = rules.filter((rule) =>
    isRuleMatched(rule, reading, today)
  );

  let status: TStatus = "OK";

  // Critical is more serious than Warning, so check it first
  if (matchedRules.some((rule) => rule.status === "Critical")) {
    status = "Critical";
  } else if (matchedRules.length > 0) {
    status = "Warning";
  }

  // Return all the matched rules, so user can see why the asset has this status
  const reasons = matchedRules.map((rule) => ({
    ruleId: rule.id,
    status: rule.status,
    message: rule.message,
  }));

  return { status, reasons };
};

export { getAssetStatus };
