import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    farmerCrop: { type: mongoose.Schema.Types.ObjectId, ref: "FarmerCrop" },
    quantity: { type: Number, required: true, min: 1 },
    pricePerUnit: { type: Number, required: true },
    totalPrice: { type: Number, required: true },
    adminCommission: { type: Number, default: 0 },
    netToFarmer: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "completed", "cancelled", "refunded"],
      default: "pending",
    },
    paymentMethod: { type: String, enum: ["cash", "visa"], default: "cash" },
    paymentStatus: { type: String, enum: ["unpaid", "paid", "refunded"], default: "unpaid" },
    notes: { type: String },
    deliveryAddress: { street: String, city: String, governorate: String },
    vehiclePlate: String,
    driverName: String,
    driverPhone: String,
    deliveryConfirmed: { type: Boolean, default: false },

    // ── User Snapshots (preserved after hard-delete) ──────
    buyerNameSnapshot:   { type: String },
    sellerNameSnapshot:  { type: String },
    buyerDeleted:        { type: Boolean, default: false },
    sellerDeleted:       { type: Boolean, default: false },

    // ── Crop Snapshots ────────────────────────────────────
    cropNameSnapshot:    { type: String },
    cropUnitSnapshot:    { type: String },
    productDeleted:      { type: Boolean, default: false },

    // ── Multi-product order items ─────────────────────────
    items: [{
      farmerCrop:        { type: mongoose.Schema.Types.ObjectId, ref: "FarmerCrop" },
      cropNameSnapshot:  String,
      cropUnitSnapshot:  String,
      productDeleted:    { type: Boolean, default: false },
      quantity:          Number,
      pricePerUnit:      Number,
      subtotal:          Number,
    }],

    // ── Rating ────────────────────────────────────────────
    rating: { type: Number, min: 1, max: 5 },
    ratingComment: { type: String },

    // ── Cancellation ─────────────────────────────────────
    cancellationReason: { type: String },
    cancelledAt: { type: Date },
    cancelledBy: { type: String, enum: ["farmer", "trader", "admin"] },
    refundReason: String,
    refundedAt: Date,
  },
  { timestamps: true }
);

orderSchema.index({ buyer: 1, status: 1 });
orderSchema.index({ seller: 1, status: 1 });

export const OrderModel = mongoose.model("Order", orderSchema);
