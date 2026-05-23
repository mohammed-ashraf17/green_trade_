import { Router } from "express";
import { userAuth } from "../../common/middleware/authentication.js";
import { asyncHandler, AppError } from "../../common/middleware/errorHandler.js";
import { successResponse } from "../../common/utils/successes_response/succsses.response.js";
import { ReviewModel } from "../../DB/models/index.model.js";
import { FarmerCropModel } from "../../DB/models/farmerCrop.model.js";
import { UserModel } from "../../DB/models/user.model.js";
import { OrderModel } from "../../DB/models/order.model.js";

const router = Router();

// GET /reviews/crop/:cropId - public (accessible by all roles including farmer & admin)
router.get("/crop/:cropId", asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const [reviews, total] = await Promise.all([
    ReviewModel.find({ farmerCrop: req.params.cropId })
      .populate("reviewer", "userName profilePicture")
      .skip((page - 1) * limit).limit(Number(limit)).sort({ createdAt: -1 }),
    ReviewModel.countDocuments({ farmerCrop: req.params.cropId }),
  ]);

  // Compute average from these reviews
  const allReviews = await ReviewModel.find({ farmerCrop: req.params.cropId });
  const avgRating = allReviews.length
    ? allReviews.reduce((s, r) => s + (r.productRating || r.rating || 0), 0) / allReviews.length
    : 0;

  successResponse(res, {
    message: "Reviews fetched",
    data: {
      reviews,
      total,
      averageRating: Math.round(avgRating * 10) / 10,
      pages: Math.ceil(total / limit),
    },
  });
}));

// GET /reviews/farmer/:farmerId - public — farmer's rating
router.get("/farmer/:farmerId", asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const [reviews, total] = await Promise.all([
    ReviewModel.find({ farmer: req.params.farmerId })
      .populate("reviewer", "userName profilePicture")
      .skip((page - 1) * limit).limit(Number(limit)).sort({ createdAt: -1 }),
    ReviewModel.countDocuments({ farmer: req.params.farmerId }),
  ]);
  const farmer = await UserModel.findById(req.params.farmerId).select("userName averageRating ratingCount");
  successResponse(res, { message: "Farmer reviews fetched", data: { reviews, total, farmer } });
}));

// GET /reviews/my-review/:cropId - check if current user reviewed this crop
router.get("/my-review/:cropId", userAuth, asyncHandler(async (req, res) => {
  const existing = await ReviewModel.findOne({
    farmerCrop: req.params.cropId,
    reviewer: req.user._id,
  }).select("_id rating productRating comment createdAt");
  successResponse(res, { message: "My review fetched", data: { review: existing || null } });
}));

// GET /reviews/my-review-by-order/:orderId - check if current user reviewed this order
router.get("/my-review-by-order/:orderId", userAuth, asyncHandler(async (req, res) => {
  const existing = await ReviewModel.findOne({
    order: req.params.orderId,
    reviewer: req.user._id,
  }).select("_id productRating farmerRating comment createdAt");
  successResponse(res, { message: "Review check fetched", data: { reviewed: !!existing, review: existing || null } });
}));

// GET /reviews/farmer-crops/:farmerId - get all reviews for all crops of a farmer (for admin/farmer dashboard)
router.get("/farmer-crops/:farmerId", asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const { FarmerCropModel } = await import("../../DB/models/farmerCrop.model.js");

  // Get all farmerCrop IDs belonging to this farmer
  const crops = await FarmerCropModel.find({ farmer: req.params.farmerId }).select("_id name");
  const cropIds = crops.map(c => c._id);

  const [reviews, total] = await Promise.all([
    ReviewModel.find({ farmerCrop: { $in: cropIds } })
      .populate("reviewer", "userName profilePicture")
      .populate("farmerCrop", "name")
      .skip((page - 1) * limit).limit(Number(limit)).sort({ createdAt: -1 }),
    ReviewModel.countDocuments({ farmerCrop: { $in: cropIds } }),
  ]);

  successResponse(res, { message: "Farmer crop reviews fetched", data: { reviews, total, pages: Math.ceil(total / limit) } });
}));

// POST /reviews - trader submits product + farmer rating after completed order
router.post("/", userAuth, asyncHandler(async (req, res) => {
  if (req.user.role !== "trader") throw new AppError("Only traders can review", 403);
  const { orderId, productRating, farmerRating, comment } = req.body;
  if (!orderId) throw new AppError("orderId is required", 400);
  if (!productRating && !farmerRating) throw new AppError("At least one rating (product or farmer) is required", 400);

  const order = await OrderModel.findOne({
    _id: orderId,
    buyer: req.user._id,
    status: { $in: ["completed", "refunded"] },
  });
  if (!order) throw new AppError("Order not found or not completed", 404);

  const existing = await ReviewModel.findOne({ order: orderId, reviewer: req.user._id });
  if (existing) throw new AppError("Already reviewed this order", 409);

  // Support multi-item orders: use first available farmerCrop from items, else top-level
  const targetFarmerCropId =
    order.farmerCrop ||
    (order.items && order.items.length > 0 ? order.items[0].farmerCrop : null);

  const overallRating = productRating || farmerRating;

  const review = await ReviewModel.create({
    order: orderId,
    farmerCrop: targetFarmerCropId || undefined,
    farmer: order.seller,
    reviewer: req.user._id,
    productRating: productRating ? Number(productRating) : undefined,
    farmerRating: farmerRating ? Number(farmerRating) : undefined,
    rating: Number(overallRating),
    comment,
  });

  // Update crop average rating (product rating)
  if (productRating && targetFarmerCropId) {
    const cropReviews = await ReviewModel.find({
      farmerCrop: targetFarmerCropId,
      productRating: { $exists: true, $ne: null },
    });
    const avg = cropReviews.reduce((s, r) => s + (r.productRating || r.rating), 0) / cropReviews.length;
    await FarmerCropModel.findByIdAndUpdate(targetFarmerCropId, {
      averageRating: Math.round(avg * 10) / 10,
      reviewCount: cropReviews.length,
    });
  }

  // Update farmer average rating
  if (farmerRating && order.seller) {
    const farmerReviews = await ReviewModel.find({
      farmer: order.seller,
      farmerRating: { $exists: true, $ne: null },
    });
    const farmerAvg = farmerReviews.reduce((s, r) => s + (r.farmerRating || r.rating), 0) / farmerReviews.length;
    await UserModel.findByIdAndUpdate(order.seller, {
      averageRating: Math.round(farmerAvg * 10) / 10,
      ratingCount: farmerReviews.length,
    });
  }

  successResponse(res, { message: "Review submitted", data: review, statusCode: 201 });
}));

export default router;
