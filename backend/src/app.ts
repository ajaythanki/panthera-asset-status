import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import assetRouter from "./routes/asset.js";
import authRouter from "./routes/auth.js";
import {
  errorMiddleware,
  requestLogger,
  unknownEndpoint,
} from "./utils/middleware.js";

const app = express();

app.use(helmet()); // adds security headers
app.use(express.json());
app.use(cookieParser());
app.use(requestLogger);

app.use("/api/auth", authRouter);
app.use("/api/assets", assetRouter);

app.use(unknownEndpoint);
app.use(errorMiddleware);

export default app;
