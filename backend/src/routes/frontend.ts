import path from "node:path";
import express from "express";
import ErrorHandler from "../utils/ErrorHandler.js";

// Same server returns the API and the React app, so only one address is needed
const getFrontendRouter = (frontendPath: string) => {
  const router = express.Router();

  router.use(express.static(frontendPath));

  // Pages like /audit-log are only in React, so return index.html for them
  router.get("/{*page}", (req, res, next) => {
    if (path.extname(req.path)) return next(); // file like /assets/old.js

    res.sendFile("index.html", { root: frontendPath }, (error) => {
      if (error && !res.headersSent) {
        next(new ErrorHandler("Frontend is not built", 404));
      }
    });
  });

  return router;
};

export { getFrontendRouter };
