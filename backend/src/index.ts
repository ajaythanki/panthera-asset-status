import mongoose from "mongoose";
import app from "./app.js";
import { MONGODB_URI, PORT } from "./utils/config.js";
import * as logger from "./utils/logger.js";
import { updateStatuses } from "./utils/updateStatuses.js";

const oneHour = 60 * 60 * 1000; // minutes * seconds * milliseconds

const startServer = async () => {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    logger.info(`Connected to MongoDB: ${mongoose.connection.host}`);

    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
    });

    // Rules file can be changed before a restart, so refresh once at the start also
    // It can take a minute for 10,000 assets, so it runs after the server is started
    updateStatuses();
    setInterval(updateStatuses, oneHour);
  } catch (error) {
    logger.error("Failed to start the server:", error);
    process.exit(1);
  }
};

startServer();
