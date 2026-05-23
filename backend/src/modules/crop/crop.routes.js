import { Router } from "express";
import { asyncHandler, AppError } from "../../common/middleware/errorHandler.js";
import { successResponse } from "../../common/utils/successes_response/succsses.response.js";
import { FarmerCropModel } from "../../DB/models/farmerCrop.model.js";
import { CategoryModel } from "../../DB/models/index.model.js";
import { userAuth } from "../../common/middleware/authentication.js";
import { authorize } from "../../common/middleware/authorization.js";
import { deleteFromCloud } from "../../common/utils/cloudinary.js";

const router = Router();

// GET /crops - public marketplace browse
router.get("/", asyncHandler(async (req, res) => {
  const { page=1, limit=16, search, category, categoryName, governorate, minPrice, maxPrice, sortBy="createdAt", sortOrder=-1 } = req.query;
  const filter = { status: "available" };

  if (search) filter.name = { $regex: search, $options: "i" };
  if (category) filter.category = category;
  if (governorate) filter.governorate = { $regex: governorate, $options: "i" };
  if (categoryName) {
    const { AdminProductModel } = await import("../../DB/models/index.model.js");
    const matchingProducts = await AdminProductModel.find({ categoryName }, "_id");
    filter.adminProduct = { $in: matchingProducts.map(p => p._id) };
  }
  if (minPrice || maxPrice) {
    filter.pricePerUnit = {};
    if (minPrice) filter.pricePerUnit.$gte = Number(minPrice);
    if (maxPrice) filter.pricePerUnit.$lte = Number(maxPrice);
  }

  const sort = { [sortBy]: Number(sortOrder) };

  const [crops, total] = await Promise.all([
    FarmerCropModel.find(filter)
      .populate("farmer", "userName profilePicture address phone")
      .populate("category", "name")
      .populate("adminProduct", "name officialPrice")
      .skip((page - 1) * limit).limit(Number(limit))
      .sort(sort),
    FarmerCropModel.countDocuments(filter),
  ]);

  successResponse(res, { message: "Crops fetched", data: { crops, total, pages: Math.ceil(total / limit) } });
}));

// GET /crops/categories
router.get("/categories", asyncHandler(async (req, res) => {
  const categories = await CategoryModel.find().sort({ name: 1 });
  successResponse(res, { message: "Categories fetched", data: categories });
}));

// GET /crops/:id
router.get("/:id", asyncHandler(async (req, res) => {
  const crop = await FarmerCropModel.findById(req.params.id)
    .populate("farmer", "userName profilePicture address phone")
    .populate("category", "name")
    .populate("adminProduct", "name officialPrice");
  if (!crop || crop.status !== "available") throw new AppError("Crop not found", 404);
  successResponse(res, { message: "Crop fetched", data: crop });
}));

// DELETE /crops/:id — only admin can delete a marketplace listing
router.delete("/:id", userAuth, authorize("admin"), asyncHandler(async (req, res) => {
  const crop = await FarmerCropModel.findByIdAndDelete(req.params.id);
  if (!crop) throw new AppError("Crop not found", 404);
  if (crop.images?.length) {
    await Promise.allSettled(crop.images.map(img => img.public_id ? deleteFromCloud(img.public_id) : null));
  }
  successResponse(res, { message: "Crop deleted from marketplace" });
}));

export default router;
