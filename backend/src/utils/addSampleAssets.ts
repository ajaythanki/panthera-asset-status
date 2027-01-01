import Asset from "../models/asset.js";
import { getSampleAssets } from "./sampleAssets.js";
import { saveNewAsset } from "./saveNewAsset.js";

const addSampleAssets = async () => {
  let addedCount = 0;

  for (const sampleAsset of getSampleAssets(new Date())) {
    // Asset can be changed by a user, so do not add it again
    const isAssetExist = await Asset.exists({ assetId: sampleAsset.assetId });
    if (isAssetExist) continue;

    await saveNewAsset(sampleAsset, "system");
    addedCount++;
  }

  return addedCount;
};

export { addSampleAssets };
