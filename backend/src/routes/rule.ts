import express from "express";
import { create, getAll, updateByID } from "../controllers/rule.js";
import { checkValidation, isAdmin, isAuth } from "../utils/middleware.js";
import { validateNewRule, validateRuleUpdate } from "../utils/validator.js";

const router = express.Router();

// All the routes need a login
router.use(isAuth);

router
  .get("/", getAll) // route: GET /api/rules - Get all the rules that are used now
  .post("/", isAdmin, validateNewRule, checkValidation, create) // route: POST /api/rules - Add a new rule
  .put("/:id", isAdmin, validateRuleUpdate, checkValidation, updateByID); // route: PUT /api/rules/:id - Update a rule

export default router;
