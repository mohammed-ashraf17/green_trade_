import { createClient } from "redis";
import { config } from "../../../config/config.service.js";

export const redisClient = createClient({ url: config.REDIS_URL });

redisClient.on("error", (err) => console.error("Redis error:", err));
redisClient.on("connect", () => console.log("Redis connected"));

export const connectRedis = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
};
