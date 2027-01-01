import { fileURLToPath } from "node:url";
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

// Number of proxies in front of the server, needed to know the address of the user
const TRUST_PROXY = Number(process.env.TRUST_PROXY || 0);

if (!Number.isInteger(TRUST_PROXY) || TRUST_PROXY < 0) {
  throw new Error("TRUST_PROXY must be a number of proxies, like 0 or 1");
}

// Folder created by npm run build in frontend
const FRONTEND_PATH = fileURLToPath(
  new URL("../../../frontend/dist", import.meta.url)
);

// Rules of the json file are loaded only once, so restart the server after changing it
// Use getRules to get them with the rules of the database
const RULES = await loadRules(process.env.RULES_PATH || defaultRulesPath);

export {
  COOKIE_SECURE,
  FRONTEND_PATH,
  JWT_SECRET,
  MONGODB_URI,
  PORT,
  RULES,
  TRUST_PROXY,
};
