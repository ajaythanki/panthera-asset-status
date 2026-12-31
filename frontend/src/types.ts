// Types used in the whole frontend

export interface IUser {
  username: string;
  role: "viewer" | "operator";
}

export interface ICredentials {
  username: string;
  password: string;
}
