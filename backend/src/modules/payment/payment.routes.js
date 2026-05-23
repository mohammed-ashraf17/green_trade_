import { Router } from "express";
import { userAuth } from "../../common/middleware/authentication.js";
import { asyncHandler, AppError } from "../../common/middleware/errorHandler.js";
import { successResponse } from "../../common/utils/successes_response/succsses.response.js";
import { PaymentModel } from "../../DB/models/index.model.js";
import { OrderModel } from "../../DB/models/order.model.js";

const router = Router();
router.use(userAuth);

// POST /payments - create payment for an order
router.post("/", asyncHandler(async (req, res) => {
  const { orderId, method = "cash" } = req.body;

  const order = await OrderModel.findOne({ _id: orderId, buyer: req.user._id, status: "accepted" });
  if (!order) throw new AppError("Order not found or not accepted", 404);

  const existing = await PaymentModel.findOne({ order: orderId, status: { $in: ["pending", "completed"] } });
  if (existing) throw new AppError("Payment already exists for this order", 409);

  const fee = Math.round(order.totalPrice * 0.02); // 2% fee
  const payment = await PaymentModel.create({
    order: orderId,
    payer: req.user._id,
    amount: order.totalPrice,
    fee,
    method,
    status: "pending",
    // Snapshot payer info at creation so it's preserved if user is deleted
    payerNameSnapshot:  req.user.userName || "",
    payerEmailSnapshot: req.user.email    || "",
  });

  successResponse(res, { message: "Payment created", data: payment, statusCode: 201 });
}));

// GET /payments - my payments
router.get("/", asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const filter = { payer: req.user._id };

  const [payments, total] = await Promise.all([
    PaymentModel.find(filter)
      .populate("order")
      .skip((page - 1) * limit).limit(Number(limit)).sort({ createdAt: -1 }),
    PaymentModel.countDocuments(filter),
  ]);

  successResponse(res, { message: "Payments fetched", data: { payments, total } });
}));

export default router;
