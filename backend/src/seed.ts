import mongoose from "mongoose";
import { addInitialUsers } from "./utils/addInitialUsers.js";
import { addSampleAssets } from "./utils/addSampleAssets.js";
import { MONGODB_URI } from "./utils/config.js";
import * as logger from "./utils/logger.js";

const seed = async () => {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });

    const userCount = await addInitialUsers({
      admin: process.env.ADMIN_PASSWORD || "",
      operator: process.env.OPERATOR_PASSWORD || "",
      viewer: process.env.VIEWER_PASSWORD || "",
    });
    logger.info(`${userCount} users added`);

    const assetCount = await addSampleAssets();
    logger.info(`${assetCount} sample assets added`);
  } catch (error) {
    logger.error("Failed to add the data:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seed();
