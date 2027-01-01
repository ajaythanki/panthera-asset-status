import mongoose from "mongoose";
import { IRule } from "../types.js";

// Rules added or updated by the admin, all the other rules are in config/rules.json
const ruleSchema = new mongoose.Schema<IRule>(
  {
    id: {
      type: String,
      required: [true, "Rule ID is required"],
      unique: true,
    },
    field: {
      type: String,
      enum: ["fuelPercent", "daysSinceService", "faultCodeCount"],
      required: [true, "Rule field is required"],
    },
    operator: {
      type: String,
      enum: ["lessThan", "greaterThan"],
      required: [true, "Rule operator is required"],
    },
    value: {
      type: Number,
      required: [true, "Rule value is required"],
    },
    status: {
      type: String,
      enum: ["Warning", "Critical"],
      required: [true, "Rule status is required"],
    },
    message: {
      type: String,
      required: [true, "Rule message is required"],
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IRule>("Rule", ruleSchema);
