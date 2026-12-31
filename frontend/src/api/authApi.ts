import { ICredentials, IUser } from "../types";
import api from "./axios";

const userLogin = async (credentials: ICredentials) => {
  const { data } = await api.post<{ user: IUser }>("/auth/login", credentials);
  return data;
};

const userLogout = async () => {
  await api.post("/auth/logout");
};

const getMe = async () => {
  const { data } = await api.get<{ user: IUser }>("/auth/me");
  return data;
};

export { getMe, userLogin, userLogout };
