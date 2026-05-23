import { Router } from "express";
import { adminAuth, userAuth } from "../../common/middleware/authentication.js";
import { authorize } from "../../common/middleware/authorization.js";
import { asyncHandler, AppError } from "../../common/middleware/errorHandler.js";
import { successResponse } from "../../common/utils/successes_response/succsses.response.js";
import { uploadSingle } from "../../common/middleware/multer.js";
import { uploadBufferToCloud, deleteFromCloud } from "../../common/utils/cloudinary.js";
import { AdminProductModel, NotificationModel } from "../../DB/models/index.model.js";
import { FarmerCropModel } from "../../DB/models/farmerCrop.model.js";
import { UserModel } from "../../DB/models/user.model.js";

const adminMarketRouterRouter = Router();

// ── Public: View admin marketplace ───────────────────────
adminMarketRouterRouter.get("/", asyncHandler(async (req, res) => {
  const { page = 1, limit = 16, search, category, categoryName } = req.query;
  const filter = { isActive: true };
  if (search) filter.name = { $regex: search, $options: "i" };
  if (category) filter.category = category;
  if (categoryName) filter.categoryName = categoryName;

  const [products, total] = await Promise.all([
    AdminProductModel.find(filter)
      .populate("category", "name")
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .sort({ updatedAt: -1 }),
    AdminProductModel.countDocuments(filter),
  ]);

  successResponse(res, { message: "Admin marketplace fetched", data: { products, total, pages: Math.ceil(total / limit) } });
}));

adminMarketRouterRouter.get("/:id", asyncHandler(async (req, res) => {
  const product = await AdminProductModel.findById(req.params.id).populate("category", "name");
  if (!product) throw new AppError("Product not found", 404);
  successResponse(res, { message: "Product fetched", data: product });
}));

// ── Admin CRUD ────────────────────────────────────────────
adminMarketRouterRouter.post("/", adminAuth, authorize("admin"), uploadSingle("image"), asyncHandler(async (req, res) => {
  const { name, officialPrice, unit, description, category, categoryName } = req.body;
  if (!name || !officialPrice) throw new AppError("name and officialPrice are required", 400);

  let image = null;
  if (req.file) {
    image = await uploadBufferToCloud(req.file.buffer, "green_trade/admin_products");
  }

  const product = await AdminProductModel.create({
    name, officialPrice: Number(officialPrice), unit, description,
    category, categoryName: categoryName || "vegetables",
    image, updatedBy: req.user._id,
  });

  // Notify all active farmers
  const farmers = await UserModel.find({ role: "farmer", status: "active" }, "_id");
  if (farmers.length > 0) {
    await NotificationModel.insertMany(farmers.map(f => ({
      user: f._id,
      type: "new_admin_product",
      title: "New Product Available in Marketplace",
      body: `"${name}" has been added to the official marketplace at ${officialPrice} EGP/${unit || "kg"}. You can now list this product.`,
      data: { productId: product._id, redirectTo: "/dashboard/official-market" },
    })));
  }

  successResponse(res, { message: "Product created", data: product, statusCode: 201 });
}));

adminMarketRouterRouter.patch("/:id", adminAuth, authorize("admin"), uploadSingle("image"), asyncHandler(async (req, res) => {
  const product = await AdminProductModel.findById(req.params.id);
  if (!product) throw new AppError("Product not found", 404);

  const allowed = ["name", "officialPrice", "unit", "description", "category", "categoryName", "isActive"];
  allowed.forEach(k => { if (req.body[k] !== undefined) product[k] = req.body[k]; });
  product.updatedBy = req.user._id;

  if (req.file) {
    if (product.image?.public_id) await deleteFromCloud(product.image.public_id);
    product.image = await uploadBufferToCloud(req.file.buffer, "green_trade/admin_products");
  }

  await product.save();
  successResponse(res, { message: "Product updated", data: product });
}));

// ── DELETE: cascade-removes farmer listings + marks transactions ──
adminMarketRouterRouter.delete("/:id", adminAuth, authorize("admin"), asyncHandler(async (req, res) => {
  const { OrderModel } = await import("../../DB/models/order.model.js");

  const product = await AdminProductModel.findByIdAndDelete(req.params.id);
  if (!product) throw new AppError("Product not found", 404);
  if (product.image?.public_id) await deleteFromCloud(product.image.public_id);

  // Find all farmer crops linked to this admin product
  const affectedCrops = await FarmerCropModel.find({ adminProduct: product._id }, "farmer name images _id");

  if (affectedCrops.length > 0) {
    for (const crop of affectedCrops) {
      if (crop.images?.length) {
        await Promise.allSettled(crop.images.map(img => img.public_id ? deleteFromCloud(img.public_id) : null));
      }
    }
    await FarmerCropModel.deleteMany({ adminProduct: product._id });

    const uniqueFarmerIds = [...new Set(affectedCrops.map(c => c.farmer.toString()))];
    await NotificationModel.insertMany(uniqueFarmerIds.map(farmerId => ({
      user: farmerId,
      type: "product_removed_by_admin",
      title: "Product No Longer Supported",
      body: `The admin has removed "${product.name}" from the platform. Your listing has been automatically removed.`,
      data: { productName: product.name },
    })));
  }

  // Mark all transactions that referenced this product as deleted
  const affectedCropIds = affectedCrops.map(c => c._id);

  // Update top-level single-crop orders
  await OrderModel.updateMany(
    { farmerCrop: { $in: affectedCropIds } },
    { $set: { productDeleted: true, cropNameSnapshot: product.name } }
  );

  // Update individual items inside multi-crop orders
  await OrderModel.updateMany(
    { "items.farmerCrop": { $in: affectedCropIds } },
    {
      $set: {
        "items.$[el].productDeleted": true,
        "items.$[el].cropNameSnapshot": product.name,
      }
    },
    { arrayFilters: [{ "el.farmerCrop": { $in: affectedCropIds } }] }
  );

  successResponse(res, { message: "Product deleted, farmer listings removed, transaction history preserved" });
}));

export default adminMarketRouterRouter;
