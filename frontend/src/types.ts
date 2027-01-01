// Types used in the whole frontend

export interface IUser {
  username: string;
  role: "viewer" | "operator" | "admin";
}

export interface ICredentials {
  username: string;
  password: string;
}

export type TAssetType = "vehicle" | "generator" | "radio";
export type TStatus = "OK" | "Warning" | "Critical";

// Values of an asset that an operator can add or update
export interface IReading {
  assetId: string;
  type: TAssetType;
  location: { latitude: number; longitude: number };
  fuelPercent: number;
  lastServiceDate: string; // YYYY-MM-DD
  faultCodes: string[];
}

export interface IAsset extends IReading {
  status: TStatus;
  reasons: { ruleId: string; status: TStatus; message: string }[];
}

export interface IAssetList {
  assets: IAsset[];
  counts: Record<TStatus, number>;
  total: number;
}

export interface IAuditLog {
  id: string;
  assetId?: string;
  ruleId?: string; // only when a rule is changed
  action: "create" | "update";
  changedBy: string;
  changes: { field: string; oldValue?: unknown; newValue?: unknown }[];
  createdAt: string;
}

export interface IAuditLogList {
  auditLogs: IAuditLog[];
  total: number;
}

export interface IPage {
  page: number;
  limit: number;
}
