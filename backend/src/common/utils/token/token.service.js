import jwt from "jsonwebtoken";
import { config } from "../../../../config/config.service.js";

export const generateToken = (payload, expiresIn = config.JWT_ACCESS_EXPIRY) => {
  return jwt.sign(payload, config.JWT_SECRET, { expiresIn });
};

export const verifyToken = (token) => {
  return jwt.verify(token, config.JWT_SECRET);
};

export const generateTokenPair = (payload) => ({
  access_token: generateToken(payload, config.JWT_ACCESS_EXPIRY),
  refresh_token: generateToken({ ...payload, type: "refresh" }, config.JWT_REFRESH_EXPIRY),
});
