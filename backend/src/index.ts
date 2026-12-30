import mongoose from "mongoose";
import app from "./app.js";
import { MONGODB_URI, PORT, RULES } from "./utils/config.js";
import * as logger from "./utils/logger.js";
import { refreshStatuses } from "./utils/refreshStatuses.js";

const oneHour = 60 * 60 * 1000; // minutes * seconds * milliseconds

const updateStatuses = async () => {
  try {
    const updatedCount = await refreshStatuses(RULES, new Date());
    logger.info(`Status changed for ${updatedCount} assets`);
  } catch (error) {
    logger.error("Failed to refresh statuses:", error);
  }
};

const startServer = async () => {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    logger.info(`Connected to MongoDB: ${mongoose.connection.host}`);

    // Rules can be changed before a restart, so refresh once at the start also
    await updateStatuses();
    setInterval(updateStatuses, oneHour);

    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
    });
  } catch (error) {
    logger.error("Failed to start the server:", error);
    process.exit(1);
  }
};

startServer();
