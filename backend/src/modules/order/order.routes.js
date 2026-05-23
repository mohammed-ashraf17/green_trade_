import { Router } from "express";
import { userAuth } from "../../common/middleware/authentication.js";
import { asyncHandler, AppError } from "../../common/middleware/errorHandler.js";
import { successResponse } from "../../common/utils/successes_response/succsses.response.js";
import { OrderModel } from "../../DB/models/order.model.js";
import { FarmerCropModel } from "../../DB/models/farmerCrop.model.js";
import { PaymentModel, NotificationModel, AdminEarningsModel, FarmerBalanceModel, DeliveryConfirmationModel } from "../../DB/models/index.model.js";
import { uploadMultiple } from "../../common/middleware/multer.js";
import { uploadBufferToCloud } from "../../common/utils/cloudinary.js";
import { config } from "../../../config/config.service.js";

const router = Router();
router.use(userAuth);

// POST /orders - trader places order
router.post("/", asyncHandler(async (req, res) => {
  if (req.user.role !== "trader") throw new AppError("Only traders can place orders", 403);

  const { farmerCropId, quantity, notes, deliveryAddress, paymentMethod = "cash", cardLast4 } = req.body;
  if (!farmerCropId || !quantity) throw new AppError("farmerCropId and quantity are required", 400);
  if (!["cash", "visa"].includes(paymentMethod)) throw new AppError("Payment method must be cash or visa", 400);
  if (paymentMethod === "visa" && !cardLast4) throw new AppError("Card details required for visa payment", 400);

  // Enforce minimum order quantity for traders
  const MIN_TRADER_ORDER_QTY = 25;
  if (Number(quantity) < MIN_TRADER_ORDER_QTY) throw new AppError(`Minimum order quantity is ${MIN_TRADER_ORDER_QTY} kg`, 400);

  const crop = await FarmerCropModel.findById(farmerCropId).populate("farmer");
  if (!crop) throw new AppError("Crop not found", 404);
  if (crop.status !== "available") throw new AppError("Crop is not available", 400);
  if (crop.quantity < quantity) throw new AppError(`Only ${crop.quantity} ${crop.unit} available`, 400);
  if (crop.farmer._id.toString() === req.user._id.toString()) throw new AppError("Cannot order your own crop", 400);

  const totalPrice = crop.pricePerUnit * quantity;
  const commissionRate = config.ADMIN_COMMISSION_RATE; // 5%
  const adminCommission = Math.round(totalPrice * commissionRate / 100);
  const netToFarmer = totalPrice - adminCommission;

  const order = await OrderModel.create({
    buyer: req.user._id,
    seller: crop.farmer._id,
    farmerCrop: farmerCropId,
    cropNameSnapshot: crop.name,
    cropUnitSnapshot: crop.unit,
    quantity: Number(quantity),
    pricePerUnit: crop.pricePerUnit,
    totalPrice,
    adminCommission,
    netToFarmer,
    notes,
    deliveryAddress: deliveryAddress || req.user.address,
    paymentMethod,
  });

  await FarmerCropModel.findByIdAndUpdate(farmerCropId, { $inc: { totalOrders: 1 } });

  // Create payment record
  const payment = await PaymentModel.create({
    order: order._id,
    payer: req.user._id,
    payee: crop.farmer._id,
    amount: totalPrice,
    adminFee: adminCommission,
    netAmount: netToFarmer,
    method: paymentMethod,
    cardLast4: paymentMethod === "visa" ? cardLast4 : undefined,
    status: paymentMethod === "visa" ? "completed" : "pending",
    completedAt: paymentMethod === "visa" ? new Date() : undefined,
  });

  if (paymentMethod === "visa") {
    await OrderModel.findByIdAndUpdate(order._id, { paymentStatus: "paid" });
    await AdminEarningsModel.create({ payment: payment._id, order: order._id, amount: adminCommission, commissionRate });
    await FarmerBalanceModel.findOneAndUpdate(
      { farmer: crop.farmer._id },
      { $inc: { balance: netToFarmer, totalEarned: netToFarmer, totalOrders: 1 } },
      { upsert: true }
    );
  }

  // Notify farmer
  await NotificationModel.create({
    user: crop.farmer._id,
    type: "new_order",
    title: "New Order Received",
    body: `${req.user.userName} placed an order for ${quantity} ${crop.unit} of ${crop.name}`,
    data: { orderId: order._id },
  });

  await order.populate([
    { path: "buyer", select: "userName email" },
    { path: "seller", select: "userName email" },
    { path: "farmerCrop", select: "name pricePerUnit unit" },
  ]);

  successResponse(res, { message: "Order placed successfully", data: { order, payment, commissionBreakdown: { totalPrice, adminCommission, commissionRate, netToFarmer } }, statusCode: 201 });
}));

// POST /orders/multi - trader places order with multiple products from same farmer
router.post("/multi", asyncHandler(async (req, res) => {
  if (req.user.role !== "trader") throw new AppError("Only traders can place orders", 403);

  const { sellerId, items, notes, deliveryAddress, paymentMethod = "cash", cardLast4 } = req.body;
  if (!sellerId || !items?.length) throw new AppError("sellerId and items[] are required", 400);
  if (![" cash", "visa"].includes(paymentMethod) && !["cash","visa"].includes(paymentMethod)) throw new AppError("Payment method must be cash or visa", 400);

  let totalPrice = 0;
  const processedItems = [];

  for (const item of items) {
    const { farmerCropId, quantity } = item;
    if (!farmerCropId || !quantity) continue;

    const crop = await FarmerCropModel.findById(farmerCropId).populate("farmer");
    if (!crop || crop.status !== "available") continue;
    if (crop.farmer._id.toString() !== sellerId) continue;
    if (Number(quantity) < 25) throw new AppError(`Minimum order quantity is 25 kg per item. "${crop.name}" requires at least 25.`, 400);
    if (crop.quantity < quantity) throw new AppError(`Only ${crop.quantity} ${crop.unit} available for ${crop.name}`, 400);

    const subtotal = crop.pricePerUnit * quantity;
    totalPrice += subtotal;
    processedItems.push({
      farmerCrop: farmerCropId,
      cropNameSnapshot: crop.name,
      cropUnitSnapshot: crop.unit,
      quantity: Number(quantity),
      pricePerUnit: crop.pricePerUnit,
      subtotal,
    });
  }

  if (!processedItems.length) throw new AppError("No valid items found", 400);

  const commissionRate = config.ADMIN_COMMISSION_RATE;
  const adminCommission = Math.round(totalPrice * commissionRate / 100);
  const netToFarmer = totalPrice - adminCommission;

  // Use first item's crop for backward compatibility fields
  const firstItem = processedItems[0];

  const order = await OrderModel.create({
    buyer: req.user._id,
    seller: sellerId,
    farmerCrop: firstItem.farmerCrop,
    cropNameSnapshot: processedItems.map(i => i.cropNameSnapshot).join(", "),
    cropUnitSnapshot: firstItem.cropUnitSnapshot,
    quantity: processedItems.reduce((s, i) => s + i.quantity, 0),
    pricePerUnit: firstItem.pricePerUnit,
    totalPrice,
    adminCommission,
    netToFarmer,
    notes,
    deliveryAddress: deliveryAddress || req.user.address,
    paymentMethod,
    items: processedItems,
  });

  // Deduct stock for all items
  for (const item of processedItems) {
    await FarmerCropModel.findByIdAndUpdate(item.farmerCrop, { $inc: { totalOrders: 1 } });
  }

  const payment = await PaymentModel.create({
    order: order._id,
    payer: req.user._id,
    payee: sellerId,
    amount: totalPrice,
    adminFee: adminCommission,
    netAmount: netToFarmer,
    method: paymentMethod,
    cardLast4: paymentMethod === "visa" ? cardLast4 : undefined,
    status: paymentMethod === "visa" ? "completed" : "pending",
    completedAt: paymentMethod === "visa" ? new Date() : undefined,
  });

  if (paymentMethod === "visa") {
    await OrderModel.findByIdAndUpdate(order._id, { paymentStatus: "paid" });
    await AdminEarningsModel.create({ payment: payment._id, order: order._id, amount: adminCommission, commissionRate });
    await FarmerBalanceModel.findOneAndUpdate(
      { farmer: sellerId },
      { $inc: { balance: netToFarmer, totalEarned: netToFarmer, totalOrders: 1 } },
      { upsert: true }
    );
  }

  await NotificationModel.create({
    user: sellerId,
    type: "new_order",
    title: "New Multi-Product Order",
    body: `${req.user.userName} placed a multi-product order (${processedItems.length} products)`,
    data: { orderId: order._id },
  });

  successResponse(res, { message: "Multi-product order placed", data: { order, payment }, statusCode: 201 });
}));


router.get("/", asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status } = req.query;
  const filter = req.user.role === "farmer" ? { seller: req.user._id } : { buyer: req.user._id };
  if (status) filter.status = status;

  const [orders, total] = await Promise.all([
    OrderModel.find(filter)
      .populate("buyer", "userName email profilePicture")
      .populate("seller", "userName email profilePicture")
      .populate("farmerCrop", "name images unit")
      .skip((page - 1) * limit).limit(Number(limit)).sort({ createdAt: -1 }),
    OrderModel.countDocuments(filter),
  ]);

  // Attach delivery confirmation status
  const orderIds = orders.map(o => o._id);
  const confirmations = await DeliveryConfirmationModel.find({ order: { $in: orderIds } }, "order confirmedAt");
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

// GET /orders/analytics
router.get("/analytics", asyncHandler(async (req, res) => {
  const isFarmer = req.user.role === "farmer";
  const field = isFarmer ? "seller" : "buyer";

  const [ordersByStatus, monthlyOrders, revenueByMonth] = await Promise.all([
    OrderModel.aggregate([
      { $match: { [field]: req.user._id } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    OrderModel.aggregate([
      { $match: { [field]: req.user._id } },
      { $group: { _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } }, count: { $sum: 1 }, revenue: { $sum: "$totalPrice" } } },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]),
    PaymentModel.aggregate([
      { $match: { [isFarmer ? "payee" : "payer"]: req.user._id, status: "completed" } },
      { $group: { _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } }, total: { $sum: isFarmer ? "$netAmount" : "$amount" } } },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]),
  ]);

  successResponse(res, { message: "Analytics fetched", data: { ordersByStatus, monthlyOrders, revenueByMonth } });
}));

// GET /orders/:id
router.get("/:id", asyncHandler(async (req, res) => {
  const order = await OrderModel.findById(req.params.id)
    .populate("buyer", "userName email profilePicture address")
    .populate("seller", "userName email profilePicture address")
    .populate("farmerCrop");

  if (!order) throw new AppError("Order not found", 404);

  const isOwner = order.buyer._id.toString() === req.user._id.toString() || order.seller._id.toString() === req.user._id.toString();
  if (!isOwner) throw new AppError("Access denied", 403);

  successResponse(res, { message: "Order fetched", data: order });
}));

// PATCH accept
router.patch("/:id/accept", asyncHandler(async (req, res) => {
  if (req.user.role !== "farmer") throw new AppError("Only farmers can accept orders", 403);
  const order = await OrderModel.findOne({ _id: req.params.id, seller: req.user._id, status: "pending" });
  if (!order) throw new AppError("Order not found", 404);
  order.status = "accepted";
  await order.save();
  await FarmerCropModel.findByIdAndUpdate(order.farmerCrop, { $inc: { quantity: -order.quantity } });

  // ── Check stock thresholds and notify farmer ──────────────
  const updatedCrop = await FarmerCropModel.findById(order.farmerCrop);
  if (updatedCrop) {
    const { checkStockAndNotify } = await import("../farmerCrop/farmerCrop.routes.js").catch(() => ({}));
    // Inline the check since the helper isn't exported — replicate logic
    const LOW = 10;
    if (updatedCrop.quantity === 0 && updatedCrop.status !== "sold_out") {
      updatedCrop.status = "sold_out";
      await updatedCrop.save();
      await NotificationModel.create({
        user: updatedCrop.farmer,
        type: "product_sold_out",
        title: "Product Fully Sold Out",
        body: `Your listing of "${updatedCrop.name}" has been fully sold out and removed from the marketplace.`,
        data: { cropId: updatedCrop._id },
      });
    } else if (updatedCrop.quantity > 0 && updatedCrop.quantity <= LOW && !updatedCrop.lowStockNotified) {
      updatedCrop.lowStockNotified = true;
      await updatedCrop.save();
      await NotificationModel.create({
        user: updatedCrop.farmer,
        type: "low_stock",
        title: "Low Stock Alert",
        body: `Your listing of "${updatedCrop.name}" is running low — only ${updatedCrop.quantity} ${updatedCrop.unit} remaining.`,
        data: { cropId: updatedCrop._id },
      });
    }
  }

  await NotificationModel.create({
    user: order.buyer,
    type: "order_accepted",
    title: "Order Accepted",
    body: "Your order has been accepted by the farmer",
    data: { orderId: order._id },
  });

  successResponse(res, { message: "Order accepted", data: order });
}));

// PATCH reject
router.patch("/:id/reject", asyncHandler(async (req, res) => {
  if (req.user.role !== "farmer") throw new AppError("Only farmers can reject orders", 403);
  const order = await OrderModel.findOne({ _id: req.params.id, seller: req.user._id, status: "pending" });
  if (!order) throw new AppError("Order not found", 404);
  order.status = "rejected";
  await order.save();

  await NotificationModel.create({
    user: order.buyer,
    type: "order_rejected",
    title: "Order Rejected",
    body: "Your order has been rejected by the farmer",
    data: { orderId: order._id },
  });

  successResponse(res, { message: "Order rejected", data: order });
}));

// PATCH complete — farmer sends vehicle plate, driver name, driver phone
router.patch("/:id/complete", asyncHandler(async (req, res) => {
  const { vehiclePlate, driverName, driverPhone } = req.body;

  // ── Validation ──────────────────────────────────────────
  if (!vehiclePlate?.trim()) throw new AppError("Vehicle plate number is required", 400);
  if (!driverName?.trim()) throw new AppError("Driver name is required", 400);
  if (!driverPhone?.trim()) throw new AppError("Driver phone is required", 400);

  // Vehicle plate: 2-3 Arabic/English letters + 4 digits  (e.g. أب1234 | AB1234 | ABC-1234)
  const plateRegex = /^[A-Za-z؀-ۿ]{2,3}[-\s]?\d{4}$/;
  if (!plateRegex.test(vehiclePlate.trim()))
    throw new AppError("Invalid plate number. Format: 2-3 letters then 4 digits (e.g. AB1234 or أبج1234)", 400);

  // Driver name: Arabic or English letters, spaces allowed, min 3 chars
  const nameRegex = /^[A-Za-z؀-ۿ\s]{3,}$/;
  if (!nameRegex.test(driverName.trim()))
    throw new AppError("Driver name must be at least 3 characters (Arabic or English letters only)", 400);

  // Driver phone: exactly 11 digits
  const phoneDigits = driverPhone.replace(/[\s\-]/g, "");
  if (!/^\d{11}$/.test(phoneDigits))
    throw new AppError("Driver phone must be exactly 11 digits", 400);

  const order = await OrderModel.findOne({
    _id: req.params.id,
    $or: [{ buyer: req.user._id }, { seller: req.user._id }],
    status: "accepted",
  });
  if (!order) throw new AppError("Order not found", 404);

  order.status = "completed";
  order.deliveryConfirmed = true;
  order.vehiclePlate = vehiclePlate.trim().toUpperCase();
  order.driverName = driverName.trim();
  order.driverPhone = phoneDigits;
  await order.save();

  // Record admin earnings if cash payment
  if (order.paymentMethod === "cash") {
    await OrderModel.findByIdAndUpdate(order._id, { paymentStatus: "paid" });
    const commissionRate = config.ADMIN_COMMISSION_RATE;
    const payment = await PaymentModel.findOneAndUpdate(
      { order: order._id },
      { status: "completed", completedAt: new Date() },
      { new: true }
    );
    if (payment) {
      await AdminEarningsModel.create({ payment: payment._id, order: order._id, amount: order.adminCommission, commissionRate });
      await FarmerBalanceModel.findOneAndUpdate(
        { farmer: order.seller },
        { $inc: { balance: order.netToFarmer, totalEarned: order.netToFarmer, totalOrders: 1 } },
        { upsert: true }
      );
    }
  }

  // Notify trader with delivery info
  await NotificationModel.create({
    user: order.buyer,
    type: "order_completed",
    title: "Order Completed",
    body: `Your order is on the way! Driver: ${driverName || "N/A"}, Vehicle: ${vehiclePlate || "N/A"}`,
    data: { orderId: order._id },
  });

  successResponse(res, { message: "Order completed", data: order });
}));

// POST /orders/:id/refund — farmer can refund even completed orders
router.post("/:id/refund", asyncHandler(async (req, res) => {
  if (req.user.role !== "farmer") throw new AppError("Only farmers can issue refunds", 403);
  const { reason } = req.body;

  const order = await OrderModel.findOne({
    _id: req.params.id,
    seller: req.user._id,
    status: { $in: ["completed", "accepted"] },
  });
  if (!order) throw new AppError("Order not found or not eligible for refund", 404);

  // Disable refund if the buyer's trader account has been deleted
  const { UserModel: UM } = await import("../../DB/models/user.model.js");
  const buyer = await UM.findById(order.buyer).select("isDeleted status");
  if (buyer?.isDeleted || buyer?.status === "deleted") {
    throw new AppError("Refund is disabled — the trader account associated with this order has been deleted.", 400);
  }

  // Update order status
  order.status = "refunded";
  order.paymentStatus = "refunded";
  order.refundReason = reason || "Refunded by farmer";
  order.refundedAt = new Date();
  await order.save();

  // Update payment record
  await PaymentModel.findOneAndUpdate(
    { order: order._id },
    { status: "refunded", refundedAt: new Date() }
  );

  // Reverse farmer balance if applicable
  if (order.paymentMethod === "cash" || order.paymentMethod === "visa") {
    await FarmerBalanceModel.findOneAndUpdate(
      { farmer: req.user._id },
      { $inc: { balance: -order.netToFarmer, totalEarned: -order.netToFarmer } }
    );
  }

  // Restore crop quantity
  await FarmerCropModel.findByIdAndUpdate(order.farmerCrop, { $inc: { quantity: order.quantity } });

  // Notify trader
  await NotificationModel.create({
    user: order.buyer,
    type: "order_refunded",
    title: "Order Refunded",
    body: `The farmer has issued a refund for your order. Reason: ${reason || "No reason given"}`,
    data: { orderId: order._id },
  });

  successResponse(res, { message: "Refund issued successfully", data: order });
}));

// POST /orders/:id/delivery-confirm — Trader confirms delivery with image proof
router.post("/:id/delivery-confirm", uploadMultiple("images", 2), asyncHandler(async (req, res) => {
  if (req.user.role !== "trader") throw new AppError("Only traders can confirm delivery", 403);

  const order = await OrderModel.findOne({ _id: req.params.id, buyer: req.user._id, status: { $in: ["accepted", "completed"] } });
  if (!order) throw new AppError("Order not found or not eligible for delivery confirmation", 404);

  const existing = await DeliveryConfirmationModel.findOne({ order: order._id });
  if (existing) throw new AppError("Delivery already confirmed for this order", 409);

  let productImage = null;
  let vehiclePlateImage = null;

  if (req.files?.length) {
    const uploads = await Promise.all(req.files.map(f => uploadBufferToCloud(f.buffer, "green_trade/delivery_confirmations")));
    productImage = uploads[0] || null;
    vehiclePlateImage = uploads[1] || null;
  }

  const confirmation = await DeliveryConfirmationModel.create({
    order: order._id,
    trader: req.user._id,
    farmer: order.seller,
    productImage,
    vehiclePlateImage,
    vehiclePlateText: req.body.vehiclePlateText || null,
    notes: req.body.notes || null,
  });

  await NotificationModel.create({
    user: order.seller,
    type: "delivery_confirmed",
    title: "تم تأكيد استلام الشحنة",
    body: `أكد التاجر ${req.user.userName} استلام طلبك رقم ${order._id}`,
    data: { orderId: order._id, redirectTo: "/dashboard/orders" },
  });

  // Also notify all admins
  const { UserModel: AdminUM } = await import("../../DB/models/user.model.js");
  const admins = await AdminUM.find({ role: "admin", status: "active" }, "_id");
  if (admins.length > 0) {
    await NotificationModel.insertMany(admins.map(a => ({
      user: a._id,
      type: "delivery_confirmed",
      title: "تأكيد استلام شحنة",
      body: `التاجر ${req.user.userName} أكد استلام الشحنة للطلب #${order._id.toString().slice(-8).toUpperCase()}`,
      data: { orderId: order._id, redirectTo: "/dashboard/admin/orders" },
    })));
  }

  successResponse(res, { message: "Delivery confirmed", data: confirmation, statusCode: 201 });
}));

export default router;
