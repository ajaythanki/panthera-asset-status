import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import assetRouter from "./routes/asset.js";
import auditLogRouter from "./routes/auditLog.js";
import authRouter from "./routes/auth.js";
import { getFrontendRouter } from "./routes/frontend.js";
import ruleRouter from "./routes/rule.js";
import { COOKIE_SECURE, FRONTEND_PATH, TRUST_PROXY } from "./utils/config.js";
import {
  errorMiddleware,
  requestLogger,
  unknownEndpoint,
} from "./utils/middleware.js";

const app = express();

app.set("trust proxy", TRUST_PROXY);

// Add security headers
app.use(
  helmet({
    contentSecurityPolicy: {
      // Browser should not load the files with https, if server uses only http
      directives: { upgradeInsecureRequests: COOKIE_SECURE ? [] : null },
    },
  })
);
app.use(express.json());
app.use(cookieParser());
app.use(requestLogger);

app.use("/api/auth", authRouter);
app.use("/api/assets", assetRouter);
app.use("/api/audit-logs", auditLogRouter);
app.use("/api/rules", ruleRouter);
app.use("/api", unknownEndpoint); // should not return a page

app.use(getFrontendRouter(FRONTEND_PATH));

app.use(unknownEndpoint);
app.use(errorMiddleware);

export default app;
