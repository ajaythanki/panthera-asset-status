import { IReading, IRule } from "../types.js";

// All the values are good, so status of this reading is OK
const initialReading: IReading = {
  assetId: "VEH-001",
  type: "vehicle",
  location: { latitude: 21.1458, longitude: 79.0882 },
  fuelPercent: 80,
  lastServiceDate: "2026-12-01",
  faultCodes: [],
};

const initialRules: IRule[] = [
  {
    id: "fuel-critical",
    field: "fuelPercent",
    operator: "lessThan",
    value: 10,
    status: "Critical",
    message: "Fuel is below 10%",
  },
  {
    id: "fuel-low",
    field: "fuelPercent",
    operator: "lessThan",
    value: 25,
    status: "Warning",
    message: "Fuel is below 25%",
  },
  {
    id: "service-overdue",
    field: "daysSinceService",
    operator: "greaterThan",
    value: 90,
    status: "Warning",
    message: "Service is overdue",
  },
  {
    id: "has-fault-codes",
    field: "faultCodeCount",
    operator: "greaterThan",
    value: 0,
    status: "Critical",
    message: "Asset has fault codes",
  },
];

// Returns date as YYYY-MM-DD, use minus for the past days
const getDate = (daysFromToday: number) => {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return date.toISOString().slice(0, 10);
};

export { getDate, initialReading, initialRules };
