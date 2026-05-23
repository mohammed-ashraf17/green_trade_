import { Router } from "express";
import { adminAuth } from "../../common/middleware/authentication.js";
import { authorize } from "../../common/middleware/authorization.js";
import { asyncHandler } from "../../common/middleware/errorHandler.js";
import { successResponse } from "../../common/utils/successes_response/succsses.response.js";
import { UserModel } from "../../DB/models/user.model.js";
import { OrderModel } from "../../DB/models/order.model.js";
import { FarmerCropModel } from "../../DB/models/farmerCrop.model.js";
import { PaymentModel, NotificationModel, AdminEarningsModel, ChatModel, MessageModel, ReviewModel, DeliveryConfirmationModel } from "../../DB/models/index.model.js";
import { AppError } from "../../common/middleware/errorHandler.js";
import { deleteFromCloud } from "../../common/utils/cloudinary.js";

const router = Router();
router.use(adminAuth, authorize("admin"));

// ── Dashboard Stats ──────────────────────────────────────
router.get("/dashboard", asyncHandler(async (req, res) => {
  const [totalUsers, activeFarmers, activeTraders, totalOrders, pendingOrders, completedOrders] = await Promise.all([
    UserModel.countDocuments({ role: { $ne: "admin" } }),
    UserModel.countDocuments({ role: "farmer", status: "active" }),
    UserModel.countDocuments({ role: "trader", status: "active" }),
    OrderModel.countDocuments(),
    OrderModel.countDocuments({ status: "pending" }),
    OrderModel.countDocuments({ status: "completed" }),
  ]);

  const revenueResult = await PaymentModel.aggregate([
    { $match: { status: "completed" } },
    { $group: { _id: null, total: { $sum: "$amount" }, totalFees: { $sum: "$adminFee" } } },
  ]);
  const totalRevenue = revenueResult[0]?.total || 0;
  const adminEarnings = revenueResult[0]?.totalFees || 0;

  // Monthly revenue for chart
  const monthlyRevenue = await PaymentModel.aggregate([
    { $match: { status: "completed" } },
    { $group: { _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } }, revenue: { $sum: "$amount" }, fees: { $sum: "$adminFee" } } },
    { $sort: { "_id.year": 1, "_id.month": 1 } },
    { $limit: 12 },
  ]);

  // Payment method breakdown
  const paymentMethodBreakdown = await PaymentModel.aggregate([
    { $match: { status: "completed" } },
    { $group: { _id: "$method", count: { $sum: 1 }, total: { $sum: "$amount" } } },
  ]);

  successResponse(res, {
    message: "Dashboard stats fetched",
    data: {
      totalUsers, activeFarmers, activeTraders, totalOrders,
      pendingOrders, completedOrders, totalRevenue, adminEarnings,
      monthlyRevenue, paymentMethodBreakdown,
    },
  });
}));

// ── Users Management ─────────────────────────────────────
router.get("/users", asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, role, status } = req.query;
  const skip = (page - 1) * limit;
  const filter = { role: { $ne: "admin" } };
  if (search) filter.$or = [{ userName: { $regex: search, $options: "i" } }, { email: { $regex: search, $options: "i" } }];
  if (role) filter.role = role;
  if (status) filter.status = status;

  const [users, total] = await Promise.all([
    UserModel.find(filter).select("-password").skip(skip).limit(Number(limit)).sort({ createdAt: -1 }),
    UserModel.countDocuments(filter),
  ]);

  successResponse(res, { message: "Users fetched", data: { users, total, pages: Math.ceil(total / limit) } });
}));

router.get("/users/:userId", asyncHandler(async (req, res) => {
  const user = await UserModel.findById(req.params.userId).select("-password");
  if (!user) throw new AppError("User not found", 404);

  // Get user stats
  const isTrader = user.role === "trader";
  const orders = isTrader
    ? await OrderModel.countDocuments({ buyer: user._id })
    : await OrderModel.countDocuments({ seller: user._id });
  const payments = await PaymentModel.countDocuments({ payer: user._id });

  successResponse(res, { message: "User fetched", data: { ...user.toObject(), orders, payments } });
}));

router.patch("/users/:userId/status", asyncHandler(async (req, res) => {
  const { status, banReason = "", banDuration = "" } = req.body;
  if (!["active", "suspended"].includes(status)) throw new AppError("Invalid status", 400);

  const updateData = { status };
  if (status === "suspended") {
    let banMsg = banReason || "Violation of platform terms";
    if (banDuration) banMsg += `. Duration: ${banDuration}`;
    updateData.banReason = banMsg;
  } else {
    updateData.banReason = "";
  }

  const user = await UserModel.findByIdAndUpdate(req.params.userId, updateData, { new: true }).select("-password");
  if (!user) throw new AppError("User not found", 404);
  successResponse(res, { message: `User ${status}`, data: user });
}));

router.delete("/users/:userId", asyncHandler(async (req, res) => {
  const user = await UserModel.findById(req.params.userId);
  if (!user) throw new AppError("User not found", 404);

  const userName = user.userName;
  const userId   = user._id;

  // ── 1. Save snapshot + mark transactions as "user deleted" ──
  // As buyer (trader)
  await OrderModel.updateMany(
    { buyer: userId, buyerDeleted: { $ne: true } },
    { $set: { buyerDeleted: true, buyerNameSnapshot: userName } }
  );
  // As seller (farmer)
  await OrderModel.updateMany(
    { seller: userId, sellerDeleted: { $ne: true } },
    { $set: { sellerDeleted: true, sellerNameSnapshot: userName } }
  );
  // As payer in payments — snapshot name + email before deletion
  await PaymentModel.updateMany(
    { payer: userId, payerDeleted: { $ne: true } },
    { $set: { payerDeleted: true, payerNameSnapshot: user.userName, payerEmailSnapshot: user.email } }
  );

  // ── 2. Remove farmer crop listings ───────────────────────
  if (user.role === "farmer") {
    const crops = await FarmerCropModel.find({ farmer: userId });
    for (const crop of crops) {
      if (crop.images?.length) {
        await Promise.allSettled(crop.images.map(img => img.public_id ? deleteFromCloud(img.public_id) : null));
      }
    }
    await FarmerCropModel.deleteMany({ farmer: userId });
  }

  // ── 3. Remove cloud images ────────────────────────────────
  if (user.profilePicture?.public_id) await deleteFromCloud(user.profilePicture.public_id).catch(() => {});
  if (user.coverPicture?.length) {
    await Promise.allSettled(user.coverPicture.map(img => img.public_id ? deleteFromCloud(img.public_id) : null));
  }

  // ── 4. Remove chats, messages, notifications ─────────────
  const chats = await ChatModel.find({ participants: userId });
  const chatIds = chats.map(c => c._id);
  await MessageModel.deleteMany({ chat: { $in: chatIds } });
  await ChatModel.deleteMany({ participants: userId });
  await NotificationModel.deleteMany({ user: userId });

  // ── 5. Hard-delete the user from DB ──────────────────────
  await UserModel.findByIdAndDelete(userId);

  successResponse(res, { message: "User permanently deleted. Transaction history preserved with 'Deleted User' label." });
}));

// ── Orders Management ────────────────────────────────────
router.get("/orders", asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, search, paymentMethod } = req.query;
  const skip = (page - 1) * limit;
  const filter = {};
  if (status) filter.status = status;
  if (paymentMethod) filter.paymentMethod = paymentMethod;

  // If search is provided, first find matching users then filter orders
  if (search) {
    const users = await UserModel.find({
      userName: { $regex: search, $options: "i" },
    }, "_id");
    const userIds = users.map(u => u._id);
    filter.$or = [
      { buyer: { $in: userIds } },
      { seller: { $in: userIds } },
      { cropNameSnapshot: { $regex: search, $options: "i" } },
      { buyerNameSnapshot: { $regex: search, $options: "i" } },
      { sellerNameSnapshot: { $regex: search, $options: "i" } },
    ];
  }

  const [orders, total] = await Promise.all([
    OrderModel.find(filter)
      .populate("buyer", "userName email role")
      .populate("seller", "userName email role")
      .populate("farmerCrop", "name unit")
      .skip(skip).limit(Number(limit)).sort({ createdAt: -1 }),
    OrderModel.countDocuments(filter),
  ]);

  // Attach delivery confirmation status to each order
  const orderIds = orders.map(o => o._id);
  const confirmations = await DeliveryConfirmationModel.find({ order: { $in: orderIds } }, "order confirmedAt trader");
  const confirmMap = {};
  confirmations.forEach(c => { confirmMap[c.order.toString()] = c; });
  const ordersWithConfirm = orders.map(o => {
    const obj = o.toObject();
    const conf = confirmMap[o._id.toString()];
    obj.deliveryReceivedConfirmed = !!conf;
    obj.deliveryConfirmedAt = conf?.confirmedAt || null;
    return obj;
  });

  successResponse(res, { message: "Orders fetched", data: { orders: ordersWithConfirm, total, pages: Math.ceil(total / limit) } });
}));

// ── Payments Management ──────────────────────────────────
router.get("/payments", asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status, method, search } = req.query;
  const skip = (page - 1) * limit;
  const filter = {};
  if (status && status !== "all") filter.status = status;
  if (method && method !== "all") filter.method = method;

  // Search: match payer name (live or snapshot)
  if (search) {
    const matchingUsers = await UserModel.find({ userName: { $regex: search, $options: "i" } }).select("_id");
    const userIds = matchingUsers.map(u => u._id);
    filter.$or = [
      { payer: { $in: userIds } },
      { payerNameSnapshot: { $regex: search, $options: "i" } },
    ];
  }

  const [payments, total, revenueData] = await Promise.all([
    PaymentModel.find(filter)
      .populate("payer", "userName email")
      .populate("order")
      .skip(skip).limit(Number(limit)).sort({ createdAt: -1 }),
    PaymentModel.countDocuments(filter),
    PaymentModel.aggregate([
      { $facet: {
        totalRevenue: [{ $match: { status: "completed" } }, { $group: { _id: null, v: { $sum: "$amount" }, fees: { $sum: "$adminFee" } } }],
        byMethod: [{ $match: { status: "completed" } }, { $group: { _id: "$method", total: { $sum: "$amount" }, count: { $sum: 1 } } }],
        pending: [{ $match: { status: "pending" } }, { $count: "v" }],
      }},
    ]),
  ]);

  const stats = {
    revenue: revenueData[0].totalRevenue[0]?.v || 0,
    adminEarnings: revenueData[0].totalRevenue[0]?.fees || 0,
    pending: revenueData[0].pending[0]?.v || 0,
    byMethod: revenueData[0].byMethod,
  };

  successResponse(res, { message: "Payments fetched", data: { payments, stats, total, pages: Math.ceil(total / limit) } });
}));

// ── Admin Earnings ────────────────────────────────────────
router.get("/earnings", asyncHandler(async (req, res) => {
  const earnings = await AdminEarningsModel.find()
    .populate("payment", "amount method")
    .populate("order", "totalPrice")
    .sort({ createdAt: -1 })
    .limit(50);

  const total = await AdminEarningsModel.aggregate([
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);

  successResponse(res, { message: "Earnings fetched", data: { earnings, total: total[0]?.total || 0 } });
}));

// ── Analytics ────────────────────────────────────────────
router.get("/analytics", asyncHandler(async (req, res) => {
  const [
    totalUsersCount,
    totalOrdersCount,
    completedOrdersCount,
    totalCropsCount,
    revenueResult,
    monthlyRevenue,
    ordersByStatus,
    usersByRole,
    cropsByStatus,
    paymentMethods,
  ] = await Promise.all([
    UserModel.countDocuments({ role: { $ne: "admin" } }),
    OrderModel.countDocuments(),
    OrderModel.countDocuments({ status: "completed" }),
    FarmerCropModel.countDocuments(),
    PaymentModel.aggregate([
      { $match: { status: "completed" } },
      { $group: { _id: null, total: { $sum: "$amount" }, totalFees: { $sum: "$adminFee" } } },
    ]),
    PaymentModel.aggregate([
      { $match: { status: "completed" } },
      { $group: { _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } }, revenue: { $sum: "$amount" }, adminFee: { $sum: "$adminFee" }, count: { $sum: 1 } } },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]),
    OrderModel.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    UserModel.aggregate([
      { $match: { role: { $ne: "admin" } } },
      { $group: { _id: "$role", count: { $sum: 1 } } },
    ]),
    FarmerCropModel.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    PaymentModel.aggregate([
      { $match: { status: "completed" } },
      { $group: { _id: "$method", total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
  ]);

  const totalRevenue   = revenueResult[0]?.total    || 0;
  const adminEarnings  = revenueResult[0]?.totalFees || 0;
  const completionRate = totalOrdersCount > 0 ? (completedOrdersCount / totalOrdersCount) * 100 : 0;

  // Legacy field name for AdminDashboard.jsx compatibility
  const revenueByMonth = monthlyRevenue;

  successResponse(res, {
    message: "Analytics fetched",
    data: {
      // Stat card values
      totalRevenue,
      adminEarnings,
      totalOrders: totalOrdersCount,
      totalUsers: totalUsersCount,
      totalCrops: totalCropsCount,
      completionRate: Math.round(completionRate * 10) / 10,
      // Chart data
      monthlyRevenue,
      ordersByStatus,
      usersByRole,
      cropsByStatus,
      paymentMethods,
      // Legacy alias for AdminDashboard
      revenueByMonth,
    },
  });
}));

// ── Products (farmer crops) management ───────────────────
router.get("/crops", asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search, status } = req.query;
  const filter = {};
  if (search) filter.name = { $regex: search, $options: "i" };
  if (status) filter.status = status;

  const [crops, total] = await Promise.all([
    FarmerCropModel.find(filter)
      .populate("farmer", "userName email")
      .populate("category", "name")
      .skip((page - 1) * limit).limit(Number(limit)).sort({ createdAt: -1 }),
    FarmerCropModel.countDocuments(filter),
  ]);

  successResponse(res, { message: "Crops fetched", data: { crops, total, pages: Math.ceil(total / limit) } });
}));

router.patch("/crops/:id/status", asyncHandler(async (req, res) => {
  const { status, rejectionReason } = req.body;
  const crop = await FarmerCropModel.findByIdAndUpdate(req.params.id, { status, rejectionReason }, { new: true });
  if (!crop) throw new AppError("Crop not found", 404);
  successResponse(res, { message: "Crop status updated", data: crop });
}));

router.delete("/crops/:id", asyncHandler(async (req, res) => {
  const crop = await FarmerCropModel.findByIdAndDelete(req.params.id);
  if (!crop) throw new AppError("Crop not found", 404);
  // Delete images from cloudinary
  if (crop.images?.length) {
    await Promise.allSettled(crop.images.map(img => img.public_id ? deleteFromCloud(img.public_id) : null));
  }
  successResponse(res, { message: "Crop deleted" });
}));

// ── Admin: delete orders, payments ────────────────────────
router.delete("/orders/:id", asyncHandler(async (req, res) => {
  const order = await OrderModel.findByIdAndDelete(req.params.id);
  if (!order) throw new AppError("Order not found", 404);
  successResponse(res, { message: "Order deleted" });
}));

router.delete("/payments/:id", asyncHandler(async (req, res) => {
  const payment = await PaymentModel.findByIdAndDelete(req.params.id);
  if (!payment) throw new AppError("Payment not found", 404);
  successResponse(res, { message: "Payment deleted" });
}));

// ── Admin: cancel order with reason ──────────────────────
router.post("/orders/:id/cancel", asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const order = await OrderModel.findOne({ _id: req.params.id, status: { $nin: ["cancelled", "refunded"] } });
  if (!order) throw new AppError("Order not found or already cancelled", 404);

  order.status = "cancelled";
  order.cancellationReason = reason || "Cancelled by admin";
  order.cancelledAt = new Date();
  order.cancelledBy = "admin";
  await order.save();

  // Restore crop quantity if order was accepted
  if (["accepted", "completed"].includes(order.status)) {
    await FarmerCropModel.findByIdAndUpdate(order.farmerCrop, { $inc: { quantity: order.quantity } });
  }

  // Notify buyer and seller
  await NotificationModel.insertMany([
    { user: order.buyer, type: "order_cancelled", title: "Order Cancelled", body: `Your order has been cancelled by admin. Reason: ${reason || "No reason given"}`, data: { orderId: order._id } },
    { user: order.seller, type: "order_cancelled", title: "Order Cancelled", body: `An order was cancelled by admin. Reason: ${reason || "No reason given"}`, data: { orderId: order._id } },
  ]);

  successResponse(res, { message: "Order cancelled", data: order });
}));

// ── Admin: manually update order status ──────────────────
router.patch("/orders/:id/status", asyncHandler(async (req, res) => {
  const { status } = req.body;
  const validStatuses = ["pending", "accepted", "rejected", "completed", "cancelled", "refunded"];
  if (!validStatuses.includes(status)) throw new AppError("Invalid status", 400);

  const order = await OrderModel.findByIdAndUpdate(req.params.id, { status }, { new: true })
    .populate("buyer", "userName email")
    .populate("seller", "userName email");
  if (!order) throw new AppError("Order not found", 404);

  // Notify both parties
  await NotificationModel.insertMany([
    { user: order.buyer, type: "order_status_updated", title: "Order Status Updated", body: `Your order status has been updated to: ${status}`, data: { orderId: order._id } },
    { user: order.seller, type: "order_status_updated", title: "Order Status Updated", body: `An order status has been updated to: ${status}`, data: { orderId: order._id } },
  ]);

  successResponse(res, { message: "Order status updated", data: order });
}));

// ── Admin: refund for specific order ─────────────────────
router.post("/orders/:id/refund", asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const order = await OrderModel.findOne({ _id: req.params.id, status: { $in: ["completed", "accepted"] } });
  if (!order) throw new AppError("Order not eligible for refund", 404);
  order.status = "refunded";
  order.paymentStatus = "refunded";
  order.refundReason = reason || "Refunded by admin";
  order.refundedAt = new Date();
  await order.save();
  await PaymentModel.findOneAndUpdate({ order: order._id }, { status: "refunded", refundedAt: new Date() });
  successResponse(res, { message: "Refund issued", data: order });
}));

export default router;
