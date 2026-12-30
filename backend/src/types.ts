// Types used in the whole backend

export type TAssetType = "vehicle" | "generator" | "radio";
export type TStatus = "OK" | "Warning" | "Critical";

// Reading sent for an asset
export interface IReading {
  assetId: string;
  type: TAssetType;
  location: {
    latitude: number;
    longitude: number;
  };
  fuelPercent: number;
  lastServiceDate: string; // YYYY-MM-DD
  faultCodes: string[];
}

// Values that a rule can check
export type TRuleField = "fuelPercent" | "daysSinceService" | "faultCodeCount";

// Single rule from config/rules.json
export interface IRule {
  id: string;
  field: TRuleField;
  operator: "lessThan" | "greaterThan";
  value: number;
  status: "Warning" | "Critical";
  message: string;
}

export interface IAssetStatus {
  status: TStatus;
  reasons: { ruleId: string; status: TStatus; message: string }[];
}

// Asset saved in the database, with its latest reading and status
export interface IAsset extends IReading, IAssetStatus {
  createdAt: Date;
  updatedAt: Date;
}
