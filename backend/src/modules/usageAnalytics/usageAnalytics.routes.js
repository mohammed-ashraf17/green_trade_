import { Router } from "express";
import { userAuth } from "../../common/middleware/authentication.js";
import { adminAuth } from "../../common/middleware/authentication.js";
import { authorize } from "../../common/middleware/authorization.js";
import { asyncHandler } from "../../common/middleware/errorHandler.js";
import { successResponse } from "../../common/utils/successes_response/succsses.response.js";
import { UsageAnalyticsModel } from "../../DB/models/index.model.js";

const router = Router();

// Helper: get start of current week (Monday)
function getWeekStart() {
  const now = new Date();
  const day = now.getDay(); // 0=Sun
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(now.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

// POST /usage-analytics/ping — record session time (called by frontend periodically)
router.post("/ping", userAuth, asyncHandler(async (req, res) => {
  if (!["farmer", "trader"].includes(req.user.role)) return successResponse(res, { message: "Skipped" });
  const { minutes = 1 } = req.body;
  const weekStart = getWeekStart();
  const expiresAt = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000 + 7 * 24 * 60 * 60 * 1000); // 2 weeks

  await UsageAnalyticsModel.findOneAndUpdate(
    { user: req.user._id, weekStart },
    {
      $inc: { sessionMinutes: Number(minutes) },
      $set: { userName: req.user.userName, userRole: req.user.role, expiresAt },
    },
    { upsert: true, new: true }
  );

  successResponse(res, { message: "Usage recorded" });
}));

// GET /usage-analytics — admin only: get this week's usage
router.get("/", adminAuth, authorize("admin"), asyncHandler(async (req, res) => {
  const { search, role, minHours, maxHours } = req.query;
  const weekStart = getWeekStart();

  const filter = { weekStart };
  if (role) filter.userRole = role;
  if (search) {
    filter.userName = { $regex: search, $options: "i" };
  }
  if (minHours !== undefined || maxHours !== undefined) {
    filter.sessionMinutes = {};
    if (minHours !== undefined) filter.sessionMinutes.$gte = Number(minHours) * 60;
    if (maxHours !== undefined) filter.sessionMinutes.$lt = (Number(maxHours) + 1) * 60;
  }

  const records = await UsageAnalyticsModel.find(filter).sort({ sessionMinutes: -1 });
  successResponse(res, { message: "Usage analytics fetched", data: records });
}));

export default router;
