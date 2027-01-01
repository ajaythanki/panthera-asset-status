import { getRules } from "./getRules.js";
import * as logger from "./logger.js";
import { refreshStatuses } from "./refreshStatuses.js";

let lastUpdate = Promise.resolve();

const updateAllStatuses = async () => {
  try {
    const updatedCount = await refreshStatuses(await getRules(), new Date());
    logger.info(`Status changed for ${updatedCount} assets`);
  } catch (error) {
    logger.error("Failed to refresh statuses:", error);
  }
};

// Only one check runs at a time, so old rules can not save over the new ones
const updateStatuses = () => {
  lastUpdate = lastUpdate.then(updateAllStatuses);
  return lastUpdate;
};

export { updateStatuses };
