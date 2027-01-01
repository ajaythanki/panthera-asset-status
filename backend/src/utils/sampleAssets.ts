import { IReading, TAssetType } from "../types.js";

const oneDay = 24 * 60 * 60 * 1000; // hours * minutes * seconds * milliseconds

// All of this data is made up, 50 assets in total
// Radio has no fuel, so fuelPercent is its battery level
const assetTypes: {
  type: TAssetType;
  prefix: string;
  count: number;
  faultCode: string;
}[] = [
  { type: "vehicle", prefix: "VEH", count: 20, faultCode: "ENGINE-HOT" },
  { type: "generator", prefix: "GEN", count: 15, faultCode: "LOW-OIL" },
  { type: "radio", prefix: "RAD", count: 15, faultCode: "NO-SIGNAL" },
];

// Every 2nd asset has one of these problems, others are OK
const problems = [
  { fuelPercent: 18 }, // Warning
  { fuelPercent: 6 }, // Critical
  { daysSinceService: 120 }, // Warning
  { hasFault: true }, // Critical
  { fuelPercent: 22, daysSinceService: 100 }, // Warning, for two reasons
];

// Dates are counted from today, so statuses are the same on any day
const getSampleAssets = (today: Date) => {
  const sampleAssets: IReading[] = [];

  assetTypes.forEach(({ type, prefix, count, faultCode }) => {
    for (let number = 1; number <= count; number++) {
      const problemIndex = (number / 2 - 1) % problems.length;
      const problem = number % 2 === 0 ? problems[problemIndex] : {};

      const asset = {
        // Good values, different for every asset
        fuelPercent: 40 + ((number * 7) % 60),
        daysSinceService: 1 + ((number * 11) % 40),
        hasFault: false,
        ...problem, // changes some of the good values
      };
      const place = sampleAssets.length + 1; // 1 to 50
      const serviceTime = today.getTime() - asset.daysSinceService * oneDay;

      sampleAssets.push({
        assetId: `${prefix}-${String(number).padStart(3, "0")}`, // VEH-001
        type,
        location: {
          latitude: 21 + ((place * 37) % 100) / 100,
          longitude: 79 + ((place * 53) % 100) / 100,
        },
        fuelPercent: asset.fuelPercent,
        lastServiceDate: new Date(serviceTime).toISOString().slice(0, 10),
        faultCodes: asset.hasFault ? [faultCode] : [],
      });
    }
  });

  return sampleAssets;
};

export { getSampleAssets };
