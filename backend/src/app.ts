import express from "express";
import assetRouter from "./routes/asset.js";
import {
  errorMiddleware,
  requestLogger,
  unknownEndpoint,
} from "./utils/middleware.js";

const app = express();

app.use(express.json());
app.use(requestLogger);

app.use("/api/assets", assetRouter);

app.use(unknownEndpoint);
app.use(errorMiddleware);

export default app;
