import { isAxiosError } from "axios";
import { IReading } from "./types";

const getErrorMessage = (error: unknown) => {
  if (isAxiosError(error) && error.response?.data?.message) {
    return String(error.response.data.message);
  }
  return "Can not connect to the server. Check your connection and try again.";
};


// Date is saved as YYYY-MM-DD, show it like 1 Dec 2026
const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

// 5 decimals are enough, it is about 1 meter
const formatLocation = ({ latitude, longitude }: IReading["location"]) => {
  return `${Number(latitude.toFixed(5))}, ${Number(longitude.toFixed(5))}`;
};

export { formatDate, formatLocation, getErrorMessage };
