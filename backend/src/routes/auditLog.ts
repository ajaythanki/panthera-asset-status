import express from "express";
import { getAll } from "../controllers/auditLog.js";
import { checkValidation, isAuth } from "../utils/middleware.js";
import { validatePage } from "../utils/validator.js";

const router = express.Router();

// Audit log can only be read, so there is no route to change or delete it
router.get("/", isAuth, validatePage, checkValidation, getAll); // route: GET /api/audit-logs - Get changes, newest first

export default router;
