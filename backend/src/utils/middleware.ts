import { NextFunction, Request, Response } from "express";
import { rateLimit } from "express-rate-limit";
import { validationResult } from "express-validator";
import User from "../models/user.js";
import { COOKIE_NAME } from "./constants.js";
import ErrorHandler from "./ErrorHandler.js";
import { verifyToken } from "./helper.js";
import * as logger from "./logger.js";

// Errors of express, mongoose and MongoDB have some extra fields
interface IError extends Error {
  statusCode?: number;
  code?: number;
  keyValue?: object;
}

export const requestLogger = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // body is not logged, because it can have a password
  logger.info(req.ip, req.method, req.path);
  next();
};

// Block the login after 10 wrong passwords, so passwords can not be guessed
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: "Too many failed logins, try again after 15 minutes",
  },
});

export const isAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let userId = "";
  try {
    userId = verifyToken(req.cookies[COOKIE_NAME]).id;
  } catch {
    return next(new ErrorHandler("Unauthorized", 401));
  }

  try {
    // Get user from the database, so deleted user or changed role is known
    const user = await User.findById(userId);
    if (!user) {
      return next(new ErrorHandler("Unauthorized", 401));
    }

    req.user = user;
    next();
  } catch (error) {
    return next(error);
  }
};

export const isOperator = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Admin can do everything that an operator can
  if (req.user?.role !== "operator" && req.user?.role !== "admin") {
    return next(new ErrorHandler("Only operator can do this", 403));
  }
  next();
};

export const isAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (req.user?.role !== "admin") {
    return next(new ErrorHandler("Only admin can do this", 403));
  }
  next();
};

export const checkValidation = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  // Return errors as { field: message }, so form can show them under the inputs
  const errors: Record<string, string> = {};
  result.array({ onlyFirstError: true }).forEach((error) => {
    if (error.type === "field") {
      errors[error.path] = error.msg;
    }
  });

  res.status(400).json({
    success: false,
    message: "Validation failed",
    errors,
  });
};

export const unknownEndpoint = (req: Request, res: Response) => {
  res.status(404).json({ success: false, message: "Unknown endpoint" });
};

export const errorMiddleware = (
  err: IError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let statusCode = err.statusCode || 500;
  let message = err.message;

  // duplicate key value in db
  if (err.code === 11000) {
    statusCode = 409;
    message = `Duplicate ${Object.keys(err.keyValue || {})} entered`;
  }

  // wrong type of value for the model
  if (err.name === "CastError" || err.name === "ValidationError") {
    statusCode = 400;
  }

  // Log full details of the unknown errors, but do not show them to the user
  if (statusCode === 500) {
    logger.error(err);
    message = "Internal server error";
  } else {
    logger.error(message);
  }

  res.status(statusCode).json({ success: false, message });
};
