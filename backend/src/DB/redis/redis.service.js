import { redisClient } from "./redis.db.js";

// OTP stored ONLY in Redis — never in the database
export const setOTP = async (key, value, ttlSeconds = 600) => {
  await redisClient.set(key, value, { EX: ttlSeconds });
};

export const getOTP = async (key) => {
  return await redisClient.get(key);
};

export const delOTP = async (key) => {
  await redisClient.del(key);
};

// Token blacklist
export const blacklistToken = async (token, ttlSeconds = 86400) => {
  await redisClient.set(`bl:${token}`, "1", { EX: ttlSeconds });
};

export const isTokenBlacklisted = async (token) => {
  const val = await redisClient.get(`bl:${token}`);
  return val !== null;
};

// Generic cache helpers
export const cacheSet = async (key, value, ttlSeconds = 300) => {
  await redisClient.set(key, JSON.stringify(value), { EX: ttlSeconds });
};

export const cacheGet = async (key) => {
  const val = await redisClient.get(key);
  return val ? JSON.parse(val) : null;
};

export const cacheDel = async (key) => {
  await redisClient.del(key);
};
