import mongoose from "mongoose";

// ─── Price Tier (for dual-price listings) ─────────────────
const priceTierSchema = new mongoose.Schema({
  pricePerUnit: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 0 },
  description: { type: String },
  listedAt: { type: Date, default: Date.now },
}, { _id: true });

const farmerCropSchema = new mongoose.Schema(
  {
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    adminProduct: { type: mongoose.Schema.Types.ObjectId, ref: "AdminProduct" },
    name: { type: String, required: true, trim: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    description: { type: String },
    quantity: { type: Number, required: true, min: 0 },
    pricePerUnit: { type: Number, required: true, min: 0 },
    officialMaxPrice: { type: Number },
    unit: { type: String, default: "kg" },
    images: [{ secure_url: String, public_id: String }],
    status: { type: String, enum: ["available", "sold_out", "hidden", "rejected"], default: "available" },
    rejectionReason: String,
    governorate: { type: String },
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], default: [0, 0] },
    },
    harvestDate: { type: Date },
    totalOrders: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    // ── Dual-price support ──────────────────────────────────
    // When farmer adds stock at a NEW price, it creates a second tier.
    // priceTiers[0] = original listing, priceTiers[1] = new stock (optional)
    priceTiers: [priceTierSchema],
    lowStockNotified: { type: Boolean, default: false }, // prevent duplicate low-stock alerts
  },
  { timestamps: true }
);

farmerCropSchema.index({ farmer: 1 });
farmerCropSchema.index({ status: 1, governorate: 1 });
farmerCropSchema.index({ location: "2dsphere" });
// Allow multiple listings per farmer per adminProduct (different price/spec variations)
farmerCropSchema.index({ farmer: 1, adminProduct: 1 });

export const FarmerCropModel = mongoose.model("FarmerCrop", farmerCropSchema);
