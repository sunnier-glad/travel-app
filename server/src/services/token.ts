import jwt from "jsonwebtoken";
import { config } from "../config.js";

export interface AuthTokenPayload {
  userId: string;
}

export function signAuthToken(payload: AuthTokenPayload) {
  return jwt.sign(payload, config.JWT_SECRET, { expiresIn: "30d" });
}

export function verifyAuthToken(token: string) {
  return jwt.verify(token, config.JWT_SECRET) as AuthTokenPayload;
}
