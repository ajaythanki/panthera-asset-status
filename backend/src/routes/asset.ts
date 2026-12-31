import express from "express";
import { create, getAll, getById, updateByID } from "../controllers/asset.js";
import { checkValidation, isAuth, isOperator } from "../utils/middleware.js";
import {
  validateFilters,
  validateReading,
  validateUpdate,
} from "../utils/validator.js";

const router = express.Router();

// All the routes need a login
router.use(isAuth);

router
  .get("/", validateFilters, checkValidation, getAll) // route: GET /api/assets - Get assets, can be filtered by status
  .post("/", isOperator, validateReading, checkValidation, create) // route: POST /api/assets - Create asset from a reading
  .get("/:id", getById) // route: GET /api/assets/:id - Get asset by asset id
  .put("/:id", isOperator, validateUpdate, checkValidation, updateByID); // route: PUT /api/assets/:id - Update asset with a new reading

export default router;
