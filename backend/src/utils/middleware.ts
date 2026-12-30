import { NextFunction, Request, Response } from "express";
import { validationResult } from "express-validator";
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
  logger.info(req.method, req.path);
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
