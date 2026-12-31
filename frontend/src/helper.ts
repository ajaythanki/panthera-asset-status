import { isAxiosError } from "axios";

const getErrorMessage = (error: unknown) => {
  if (isAxiosError(error) && error.response?.data?.message) {
    return String(error.response.data.message);
  }
  return "Can not connect to the server. Check your connection and try again.";
};

export { getErrorMessage };
