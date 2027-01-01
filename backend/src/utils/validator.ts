import { body, query } from "express-validator";

const oneDay = 24 * 60 * 60 * 1000; // hours * minutes * seconds * milliseconds

// Asset ID comes from the url on update, so it is not checked here
export const validateUpdate = [
  body("type")
    .isIn(["vehicle", "generator", "radio"])
    .withMessage("Invalid asset type"),

  body("location.latitude")
    .isFloat({ min: -90, max: 90 })
    .withMessage("Invalid latitude")
    .toFloat(),

  body("location.longitude")
    .isFloat({ min: -180, max: 180 })
    .withMessage("Invalid longitude")
    .toFloat(),

  body("fuelPercent")
    .isFloat({ min: 0, max: 100 })
    .withMessage("Fuel must be between 0 and 100")
    .toFloat(),

  body("lastServiceDate")
    .isDate({ format: "YYYY-MM-DD", strictMode: true })
    .withMessage("Invalid service date")
    .custom((value) => {
      // one extra day, because it can already be tomorrow in another timezone
      if (new Date(value).getTime() > Date.now() + oneDay) {
        throw new Error("Service date can not be in the future");
      }
      return true;
    }),

  body("faultCodes").isArray().withMessage("Fault codes must be a list"),

  body("faultCodes.*")
    .isString()
    .withMessage("Fault code must be a text")
    .trim()
    .notEmpty()
    .withMessage("Fault code can not be empty"),
];

export const validateReading = [
  body("assetId")
    .isString()
    .withMessage("Asset ID is required")
    .trim()
    .notEmpty()
    .withMessage("Asset ID is required"),

  ...validateUpdate,
];

// Rule ID comes from the url on update, so it is not checked here
export const validateRuleUpdate = [
  body("field")
    .isIn(["fuelPercent", "daysSinceService", "faultCodeCount"])
    .withMessage("Invalid rule field"),

  body("operator")
    .isIn(["lessThan", "greaterThan"])
    .withMessage("Invalid operator"),

  // custom check, because isFloat also allows a list of numbers
  body("value")
    .custom((value) => typeof value === "number" && value >= 0)
    .withMessage("Value must be a number, 0 or more"),

  body("status")
    .isIn(["Warning", "Critical"])
    .withMessage("Status must be Warning or Critical"),

  body("message")
    .isString()
    .withMessage("Message is required")
    .trim()
    .notEmpty()
    .withMessage("Message is required"),
];

export const validateNewRule = [
  // ID is used in the url, so only simple text is allowed
  body("id")
    .isString()
    .withMessage("Rule ID is required")
    .matches(/^[a-z0-9-]+$/)
    .withMessage("Rule ID can have only small letters, numbers and -"),

  ...validateRuleUpdate,
];

export const validatePage = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be 1 or more"),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("Limit must be between 1 and 100"),
];

export const validateFilters = [
  query("status")
    .optional()
    .isIn(["OK", "Warning", "Critical"])
    .withMessage("Invalid status"),
  query("type")
    .optional()
    .isIn(["vehicle", "generator", "radio"])
    .withMessage("Invalid asset type"),
  ...validatePage,
];

export const validateLogin = [
  body("username")
    .isString()
    .withMessage("Username is required")
    .trim()
    .toLowerCase()
    .notEmpty()
    .withMessage("Username is required"),

  // custom check, because isString also allows a list of strings
  body("password")
    .custom((value) => typeof value === "string" && value !== "")
    .withMessage("Password is required"),
];
