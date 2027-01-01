import { TAssetType, TStatus } from "./types";

// Most serious status first, colors are from theme.ts
export const STATUSES: { status: TStatus; color: string }[] = [
  { status: "Critical", color: "error.main" },
  { status: "Warning", color: "warning.main" },
  { status: "OK", color: "success.main" },
];

export const ASSET_TYPES: TAssetType[] = ["vehicle", "generator", "radio"];

export const REFRESH_TIME = 30 * 1000; // 30 seconds
