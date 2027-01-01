import mongoose from "mongoose";
import { IAuditLog } from "../types.js";

const auditLogSchema = new mongoose.Schema<IAuditLog>(
  {
    assetId: {
      type: String,
      required: function (this: IAuditLog) {
        return !this.ruleId;
      },
    },
    ruleId: String,
    action: { type: String, enum: ["create", "update"], required: true },
    changedBy: { type: String, required: true }, // username or system
    changes: [
      {
        _id: false,
        field: { type: String, required: true },
        // value can be a number, text, list or location
        oldValue: mongoose.Schema.Types.Mixed,
        newValue: mongoose.Schema.Types.Mixed,
      },
    ],
  },
  {
    // Audit log is never updated, so only createdAt is needed
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Used to get the newest changes, of all the assets or only one asset
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ assetId: 1, createdAt: -1 });

auditLogSchema.set("toJSON", {
  transform: (document, { _id, __v, ...auditLog }) => ({
    id: _id.toString(),
    ...auditLog,
  }),
});

export default mongoose.model<IAuditLog>("AuditLog", auditLogSchema);
