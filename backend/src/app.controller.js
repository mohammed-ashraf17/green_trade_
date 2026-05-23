import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { config } from "../config/config.service.js";
import { connectDB } from "./DB/connectionBD.js";
import { connectRedis } from "./DB/redis/redis.db.js";
import { globalErrorHandler } from "./common/middleware/errorHandler.js";
import { UserModel } from "./DB/models/user.model.js";

// Routes
import userRouter from "./modules/user/user.routes.js";
import adminRouter from "./modules/admin/admin.routes.js";
import farmerCropRouter from "./modules/farmerCrop/farmerCrop.routes.js";
import cropRouter from "./modules/crop/crop.routes.js";
import orderRouter from "./modules/order/order.routes.js";
import chatRouter from "./modules/chat/chat.routes.js";
import messageRouter from "./modules/chat/message.routes.js";
import paymentRouter from "./modules/payment/payment.routes.js";

import notificationRouter from "./modules/notification/notification.routes.js";
import reviewRouter from "./modules/review/review.routes.js";
import complaintRouter from "./modules/complaint/complaint.routes.js";
import usageAnalyticsRouter from "./modules/usageAnalytics/usageAnalytics.routes.js";
import adminMarketRouterRouter from "./modules/adminMarket/adminMarket.routes.js";

const bootstrap = async () => {
  const app = express();

  app.use(helmet());
  app.use(cors({
    origin: [config.FRONTEND_URL, "http://localhost:3000", "http://localhost:3001"],
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "auth", "Authorization"],
  }));

  app.use(rateLimit({
    windowMs: config.RATE_LIMIT_WINDOW_MS,
    max: config.RATE_LIMIT_MAX,
    message: { message: "Too many requests, please try again later." },
  }));

  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));

  // Update lastSeen middleware
  app.use(async (req, res, next) => {
    try {
      const authHeader = req.headers["auth"] || "";
      const [, token] = authHeader.split(" ");
      if (token) {
        const { verifyToken } = await import("./common/utils/token/token.service.js");
        const decoded = verifyToken(token);
        if (decoded?._id) {
          await UserModel.findByIdAndUpdate(decoded._id, { lastSeen: new Date() }, { timestamps: false });
        }
      }
    } catch {}
    next();
  });

  await connectDB();
  await connectRedis();

  app.get("/health", (req, res) => res.json({ status: "OK", timestamp: new Date() }));

  // All routes
  app.use("/users", userRouter);
  app.use("/admin", adminRouter);
  app.use("/farmer/crops", farmerCropRouter);
  app.use("/crops", cropRouter);
  app.use("/orders", orderRouter);
  app.use("/chats", chatRouter);
  app.use("/messages", messageRouter);
  app.use("/payments", paymentRouter);
  app.use("/admin-market", adminMarketRouterRouter);
  app.use("/notifications", notificationRouter);
  app.use("/reviews", reviewRouter);
  app.use("/complaints", complaintRouter);
  app.use("/usage-analytics", usageAnalyticsRouter);
  

  app.use("*", (req, res) => res.status(404).json({ message: `Route ${req.originalUrl} not found` }));
  app.use(globalErrorHandler);

  app.listen(config.PORT, () => {
    console.log(`🌿 Green Trade Server running on port ${config.PORT} [${config.NODE_ENV}]`);
  });
};

export default bootstrap;
