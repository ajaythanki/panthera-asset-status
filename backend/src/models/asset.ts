import mongoose from "mongoose";
import { IAsset } from "../types.js";

const assetSchema = new mongoose.Schema<IAsset>(
  {
    assetId: {
      type: String,
      required: [true, "Asset ID is required"],
      unique: true,
    },
    type: {
      type: String,
      enum: ["vehicle", "generator", "radio"],
      required: [true, "Asset type is required"],
    },
    location: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true },
    },
    fuelPercent: {
      type: Number,
      required: true,
    },
    lastServiceDate: {
      type: String, // YYYY-MM-DD
      required: true,
    },
    faultCodes: [String],
    status: {
      type: String,
      enum: ["OK", "Warning", "Critical"],
      required: true,
    },
    reasons: [{ _id: false, ruleId: String, status: String, message: String }],
  },
  {
    timestamps: true,
  }
);

// Used when assets are filtered by status and sorted by asset id
assetSchema.index({ status: 1, assetId: 1 });

// Remove database fields from the response
assetSchema.set("toJSON", {
  transform: (document, { _id, __v, ...asset }) => asset,
});

export default mongoose.model<IAsset>("Asset", assetSchema);
