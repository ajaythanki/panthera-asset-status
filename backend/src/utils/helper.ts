import jwt from "jsonwebtoken";
import { JWT_SECRET } from "./config.js";

const tokenExpiry = 8 * 60 * 60; // 8 hours in seconds, one working day

const createToken = (id: string) => {
  return jwt.sign({ id }, JWT_SECRET, { expiresIn: tokenExpiry });
};

// Throws an error if the token is wrong or expired
const verifyToken = (token: string) => {
  return jwt.verify(token, JWT_SECRET, { algorithms: ["HS256"] }) as {
    id: string;
  };
};

export { createToken, tokenExpiry, verifyToken };
