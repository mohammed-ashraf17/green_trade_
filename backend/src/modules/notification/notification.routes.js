import { Router } from "express";
import { userAuth } from "../../common/middleware/authentication.js";
import { asyncHandler } from "../../common/middleware/errorHandler.js";
import { successResponse } from "../../common/utils/successes_response/succsses.response.js";
import { NotificationModel } from "../../DB/models/index.model.js";

const router = Router();
router.use(userAuth);

router.get("/", asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const [notifications, total, unread] = await Promise.all([
    NotificationModel.find({ user: req.user._id }).skip((page - 1) * limit).limit(Number(limit)).sort({ createdAt: -1 }),
    NotificationModel.countDocuments({ user: req.user._id }),
    NotificationModel.countDocuments({ user: req.user._id, isRead: false }),
  ]);
  successResponse(res, { message: "Notifications fetched", data: { notifications, total, unread, pages: Math.ceil(total / limit) } });
}));

router.patch("/read-all", asyncHandler(async (req, res) => {
  await NotificationModel.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  successResponse(res, { message: "All marked as read" });
}));

router.patch("/:id/read", asyncHandler(async (req, res) => {
  await NotificationModel.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { isRead: true });
  successResponse(res, { message: "Marked as read" });
}));

// DELETE a single read notification
router.delete("/:id", asyncHandler(async (req, res) => {
  const notif = await NotificationModel.findOneAndDelete({ _id: req.params.id, user: req.user._id, isRead: true });
  if (!notif) {
    // Either not found or not read yet — return graceful error
    return successResponse(res, { message: "Notification not found or not yet read", statusCode: 404 });
  }
  successResponse(res, { message: "Notification deleted" });
}));

// DELETE all read notifications for the current user
router.delete("/", asyncHandler(async (req, res) => {
  await NotificationModel.deleteMany({ user: req.user._id, isRead: true });
  successResponse(res, { message: "All read notifications deleted" });
}));

export default router;
