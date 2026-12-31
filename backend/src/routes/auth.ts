import express from "express";
import { getMe, login, logout } from "../controllers/auth.js";
import { checkValidation, isAuth, loginLimiter } from "../utils/middleware.js";
import { validateLogin } from "../utils/validator.js";

const router = express.Router();

router
  .post("/login", loginLimiter, validateLogin, checkValidation, login) // route: POST /api/auth/login - User login
  .post("/logout", logout) // route: POST /api/auth/logout - User logout
  .get("/me", isAuth, getMe); // route: GET /api/auth/me - Get logged in user

export default router;
