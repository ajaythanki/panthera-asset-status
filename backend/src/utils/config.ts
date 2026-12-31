import dotenv from "dotenv";
import { defaultRulesPath, loadRules } from "./loadRules.js";

dotenv.config({ quiet: true });

const PORT = process.env.PORT || 8080;

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/asset-status?replicaSet=rs0";

const JWT_SECRET = process.env.JWT_SECRET || "";

// Server should not start with a secret that is easy to guess
if (JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters long");
}

const COOKIE_SECURE = process.env.COOKIE_SECURE !== "false";

// Rules are loaded only once, so restart the server after changing them
const RULES = await loadRules(process.env.RULES_PATH || defaultRulesPath);

export { COOKIE_SECURE, JWT_SECRET, MONGODB_URI, PORT, RULES };
