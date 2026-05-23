import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    userName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String },
    phone: { type: String },
    role: { type: String, enum: ["farmer", "trader", "admin"], default: "trader" },
    isConfirmed: { type: Boolean, default: false },
    isVerified: { type: Boolean, default: false },
    status: { type: String, enum: ["active", "suspended", "pending", "deleted"], default: "active" },
    banReason: { type: String, default: "" },  // reason shown to user on login
    isDeleted: { type: Boolean, default: false }, // soft delete — keeps history visible
    theme: { type: String, enum: ["dark", "light"], default: "dark" },
    profilePicture: { secure_url: String, public_id: String },
    coverPicture: [{ secure_url: String, public_id: String }],
    address: {
      street: String,
      city: String,
      governorate: String,
      landMark: String,
    },
    location: {
      type: { type: String, enum: ["Point"], default: "Point" },
      coordinates: { type: [Number], default: [0, 0] },
    },
    provider: { type: String, enum: ["local", "google", "facebook"], default: "local" },
    lastSeen: { type: Date, default: Date.now },
    // Farmer rating (rated by traders)
    averageRating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

userSchema.index({ email: 1 });
userSchema.index({ role: 1, status: 1 });
userSchema.index({ location: "2dsphere" });

export const UserModel = mongoose.model("User", userSchema);
