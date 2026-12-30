import dotenv from "dotenv";
import { defaultRulesPath, loadRules } from "./loadRules.js";

dotenv.config({ quiet: true });

const PORT = process.env.PORT || 8080;

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/asset-status";

// Rules are loaded only once, so restart the server after changing them
const RULES = await loadRules(process.env.RULES_PATH || defaultRulesPath);

export { MONGODB_URI, PORT, RULES };
