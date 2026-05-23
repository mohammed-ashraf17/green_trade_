import mongoose from "mongoose";

// ─── Category ─────────────────────────────────────────────
const categorySchema = new mongoose.Schema(
  { name: { type: String, required: true, unique: true, trim: true }, icon: String },
  { timestamps: true }
);
export const CategoryModel = mongoose.model("Category", categorySchema);

// ─── Admin Market Product ──────────────────────────────────
const adminProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    categoryName: { type: String, enum: ["fruits", "vegetables", "legumes"], default: "vegetables" },
    officialPrice: { type: Number, required: true, min: 0 },
    unit: { type: String, default: "kg" },
    image: { secure_url: String, public_id: String },
    description: String,
    isActive: { type: Boolean, default: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);
export const AdminProductModel = mongoose.model("AdminProduct", adminProductSchema);

// ─── Chat ──────────────────────────────────────────────────
const chatSchema = new mongoose.Schema(
  {
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);
chatSchema.index({ participants: 1 });
export const ChatModel = mongoose.model("Chat", chatSchema);

// ─── Message ───────────────────────────────────────────────
const messageSchema = new mongoose.Schema(
  {
    chat: { type: mongoose.Schema.Types.ObjectId, ref: "Chat", required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String },
    type: { type: String, enum: ["text", "image", "voice", "bot", "location"], default: "text" },
    mediaUrl: String,
    mediaPublicId: String,
    isRead: { type: Boolean, default: false },
    // ── Chat management fields ──────────────────────────────
    isPinned: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },  // soft delete
    editedAt: { type: Date },
    // ── Location sharing ────────────────────────────────────
    location: {
      latitude: Number,
      longitude: Number,
      address: String,
    },
  },
  { timestamps: true }
);
export const MessageModel = mongoose.model("Message", messageSchema);

// ─── Payment ───────────────────────────────────────────────
const paymentSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
    payer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    payee: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    amount: { type: Number, required: true },
    adminFee: { type: Number, default: 0 },
    netAmount: { type: Number, default: 0 },
    method: { type: String, enum: ["visa", "cash", "bank_transfer"], default: "cash" },
    cardLast4: String,
    status: { type: String, enum: ["pending", "completed", "failed", "refunded"], default: "pending" },
    transactionId: { type: String },
    completedAt: Date,
    refundedAt: Date,
    // ── Snapshot fields (preserved when payer is deleted) ──
    payerNameSnapshot:  { type: String, default: "" },
    payerEmailSnapshot: { type: String, default: "" },
    payerDeleted:       { type: Boolean, default: false },
  },
  { timestamps: true }
);
export const PaymentModel = mongoose.model("Payment", paymentSchema);

// ─── Notification ─────────────────────────────────────────
const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    data: mongoose.Schema.Types.Mixed,
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);
notificationSchema.index({ user: 1, isRead: 1 });
export const NotificationModel = mongoose.model("Notification", notificationSchema);

// ─── Review ────────────────────────────────────────────────
const reviewSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
    farmerCrop: { type: mongoose.Schema.Types.ObjectId, ref: "FarmerCrop" },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User" },  // NEW: farmer rating target
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    productRating: { type: Number, min: 1, max: 5 },  // NEW: separate product rating
    farmerRating: { type: Number, min: 1, max: 5 },   // NEW: separate farmer rating
    rating: { type: Number, required: true, min: 1, max: 5 }, // overall/legacy
    comment: String,
  },
  { timestamps: true }
);
export const ReviewModel = mongoose.model("Review", reviewSchema);

// ─── DeliveryConfirmation ─────────────────────────────────
const deliveryConfirmationSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, unique: true },
    trader: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    productImage: { secure_url: String, public_id: String },
    vehiclePlateImage: { secure_url: String, public_id: String },
    vehiclePlateText: String,
    notes: String,
    confirmedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);
deliveryConfirmationSchema.index({ order: 1 });
deliveryConfirmationSchema.index({ farmer: 1 });
export const DeliveryConfirmationModel = mongoose.model("DeliveryConfirmation", deliveryConfirmationSchema);

// ─── BlockList ────────────────────────────────────────────
const blockListSchema = new mongoose.Schema(
  { token: { type: String, required: true, unique: true }, expiry: { type: Date } },
  { timestamps: true }
);
export const BlockListModel = mongoose.model("BlockList", blockListSchema);

// ─── FarmerBalance ────────────────────────────────────────
const farmerBalanceSchema = new mongoose.Schema(
  {
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    balance: { type: Number, default: 0 },
    totalEarned: { type: Number, default: 0 },
    totalOrders: { type: Number, default: 0 },
  },
  { timestamps: true }
);
export const FarmerBalanceModel = mongoose.model("FarmerBalance", farmerBalanceSchema);

// ─── AdminEarnings ────────────────────────────────────────
const adminEarningsSchema = new mongoose.Schema(
  {
    payment: { type: mongoose.Schema.Types.ObjectId, ref: "Payment", required: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
    amount: { type: Number, required: true },
    commissionRate: Number,
  },
  { timestamps: true }
);
export const AdminEarningsModel = mongoose.model("AdminEarnings", adminEarningsSchema);

// ─── Complaint ────────────────────────────────────────────
const complaintSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    userName: { type: String },
    userRole: { type: String },
    subject: { type: String, required: true, trim: true },
    details: { type: String, required: true, trim: true },
    status: { type: String, enum: ["open", "reviewed", "resolved"], default: "open" },
    // Admin reply
    adminReply: { type: String, default: "" },
    adminRepliedAt: { type: Date },
    // Soft-delete from user side: admin still sees it
    deletedByUser: { type: Boolean, default: false },
  },
  { timestamps: true }
);
complaintSchema.index({ user: 1 });
complaintSchema.index({ createdAt: 1 });
export const ComplaintModel = mongoose.model("Complaint", complaintSchema);

// ─── UsageAnalytics ───────────────────────────────────────
const usageAnalyticsSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    userName: { type: String },
    userRole: { type: String },
    sessionMinutes: { type: Number, default: 0 },
    weekStart: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);
usageAnalyticsSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
usageAnalyticsSchema.index({ user: 1, weekStart: 1 }, { unique: true });
export const UsageAnalyticsModel = mongoose.model("UsageAnalytics", usageAnalyticsSchema);
