import { Router } from "express";
import { userAuth } from "../../common/middleware/authentication.js";
import { adminAuth } from "../../common/middleware/authentication.js";
import { authorize } from "../../common/middleware/authorization.js";
import { asyncHandler, AppError } from "../../common/middleware/errorHandler.js";
import { successResponse } from "../../common/utils/successes_response/succsses.response.js";
import { ComplaintModel, NotificationModel } from "../../DB/models/index.model.js";
import { UserModel } from "../../DB/models/user.model.js";

const router = Router();

// Farmer / Trader: submit complaint
router.post("/", userAuth, asyncHandler(async (req, res) => {
  if (!["farmer", "trader"].includes(req.user.role)) throw new AppError("Only farmers and traders can submit complaints", 403);
  const { subject, details } = req.body;
  if (!subject?.trim()) throw new AppError("Subject is required", 400);
  if (!details?.trim()) throw new AppError("Details are required", 400);

  const complaint = await ComplaintModel.create({
    user: req.user._id,
    userName: req.user.userName,
    userRole: req.user.role,
    subject: subject.trim(),
    details: details.trim(),
  });

  // Notify all admins
  const admins = await UserModel.find({ role: "admin", status: "active" }).select("_id");
  if (admins.length) {
    await NotificationModel.insertMany(admins.map(a => ({
      user: a._id,
      type: "new_complaint",
      title: "New Complaint Received",
      body: `${req.user.userName} (${req.user.role}) submitted a complaint: ${subject}`,
      data: { complaintId: complaint._id },
    })));
  }

  successResponse(res, { message: "Complaint submitted", data: complaint, statusCode: 201 });
}));

// Farmer / Trader: get my complaints (includes admin replies, excludes soft-deleted)
router.get("/mine", userAuth, asyncHandler(async (req, res) => {
  const complaints = await ComplaintModel.find({ user: req.user._id, deletedByUser: { $ne: true } }).sort({ createdAt: -1 });
  successResponse(res, { message: "Complaints fetched", data: complaints });
}));

// Admin: get all complaints (search by name or role)
router.get("/", adminAuth, authorize("admin"), asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, date, role } = req.query;
  const skip = (page - 1) * limit;
  const filter = {};

  if (role) filter.userRole = role;
  if (search) {
    filter.$or = [
      { userName: { $regex: search, $options: "i" } },
      { subject: { $regex: search, $options: "i" } },
      { details: { $regex: search, $options: "i" } },
    ];
  }
  if (date) {
    const d = new Date(date);
    const next = new Date(d); next.setDate(next.getDate() + 1);
    filter.createdAt = { $gte: d, $lt: next };
  }

  const [complaints, total] = await Promise.all([
    ComplaintModel.find(filter).skip(skip).limit(Number(limit)).sort({ createdAt: -1 }),
    ComplaintModel.countDocuments(filter),
  ]);

  successResponse(res, { message: "Complaints fetched", data: { complaints, total, pages: Math.ceil(total / limit) } });
}));

// Admin: update complaint status
router.patch("/:id/status", adminAuth, authorize("admin"), asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!["open","reviewed","resolved"].includes(status)) throw new AppError("Invalid status", 400);
  const complaint = await ComplaintModel.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!complaint) throw new AppError("Complaint not found", 404);
  successResponse(res, { message: "Complaint status updated", data: complaint });
}));

// Admin: reply to a complaint and notify the user
router.post("/:id/reply", adminAuth, authorize("admin"), asyncHandler(async (req, res) => {
  const { message, status } = req.body;
  if (!message?.trim()) throw new AppError("Reply message is required", 400);

  const update = { adminReply: message.trim(), adminRepliedAt: new Date() };
  if (status && ["open","reviewed","resolved"].includes(status)) update.status = status;

  const complaint = await ComplaintModel.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!complaint) throw new AppError("Complaint not found", 404);

  // Notify the user
  await NotificationModel.create({
    user: complaint.user,
    type: "complaint_reply",
    title: "Admin replied to your complaint",
    body: message.trim(),
    data: { complaintId: complaint._id, redirectTo: "/dashboard/complaints" },
  });

  successResponse(res, { message: "Reply sent", data: complaint });
}));


// Farmer/Trader: hide own complaint from their own view (soft delete)
// The admin can still see it because we filter by deletedByUser on the user-facing GET /mine
router.delete("/:id", userAuth, asyncHandler(async (req, res) => {
  const complaint = await ComplaintModel.findOne({ _id: req.params.id, user: req.user._id });
  if (!complaint) throw new AppError("Complaint not found", 404);
  // Soft-delete: mark as hidden from user, admin still sees it
  await ComplaintModel.findByIdAndUpdate(req.params.id, { deletedByUser: true });
  successResponse(res, { message: "Complaint removed from your list" });
}));

export default router;
