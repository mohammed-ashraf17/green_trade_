import mongoose from "mongoose";
import { config } from "../../config/config.service.js";

export const connectDB = async () => {
  try {
    await mongoose.connect(config.DB_URL);
    console.log("✅ MongoDB connected successfully");
  } catch (err) {
    console.error("❌ MongoDB connection failed:", err.message);
    process.exit(1);
  }
};
