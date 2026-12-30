import express from "express";
import supertest from "supertest";
import { afterEach, describe, expect, test, vi } from "vitest";
import ErrorHandler from "../utils/ErrorHandler.js";
import * as logger from "../utils/logger.js";
import { errorMiddleware } from "../utils/middleware.js";

vi.mock("../utils/logger.js");

const getResponse = async (error: Error) => {
  const app = express();
  app.get("/", (req, res, next) => next(error));
  app.use(errorMiddleware);
  return await supertest(app).get("/");
};

afterEach(() => {
  vi.clearAllMocks();
});

describe("when a request fails", () => {
  test("ErrorHandler message and status code are returned", async () => {
    const response = await getResponse(new ErrorHandler("Asset not found", 404));
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      message: "Asset not found",
    });
  });

  test("details of an unknown error are not shown to the user", async () => {
    const response = await getResponse(new Error("password of db is wrong"));
    expect(response.status).toBe(500);
    expect(response.body).toEqual({
      success: false,
      message: "Internal server error",
    });
  });

  test("full error is logged only when it is unknown", async () => {
    const unknownError = new Error("password of db is wrong");
    await getResponse(unknownError);
    expect(logger.error).toHaveBeenLastCalledWith(unknownError);

    await getResponse(new ErrorHandler("Asset not found", 404));
    expect(logger.error).toHaveBeenLastCalledWith("Asset not found");
  });
});
