// Types used in the whole backend

export type TAssetType = "vehicle" | "generator" | "radio";
export type TStatus = "OK" | "Warning" | "Critical";
export type TRole = "viewer" | "operator" | "admin";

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

// Single rule from config/rules.json or from the database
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

// One change of an asset or a rule: who changed what, and when
export interface IAuditLog {
  assetId?: string;
  ruleId?: string; // only when a rule is changed
  action: "create" | "update";
  changedBy: string;
  changes: { field: string; oldValue?: unknown; newValue?: unknown }[];
  createdAt: Date;
}

export interface IUser {
  username: string;
  password: string; // hashed
  role: TRole;
}

export interface IUserMethods {
  comparePassword: (enteredPassword: string) => Promise<boolean>;
}

// isAuth adds the logged in user to the request
declare global {
  namespace Express {
    interface Request {
      user?: Pick<IUser, "username" | "role">;
    }
  }
}
