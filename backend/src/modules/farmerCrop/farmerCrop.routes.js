import { Router } from "express";
import { userAuth } from "../../common/middleware/authentication.js";
import { authorize } from "../../common/middleware/authorization.js";
import { asyncHandler, AppError } from "../../common/middleware/errorHandler.js";
import { successResponse } from "../../common/utils/successes_response/succsses.response.js";
import { uploadMultiple } from "../../common/middleware/multer.js";
import { FarmerCropModel } from "../../DB/models/farmerCrop.model.js";
import { AdminProductModel, NotificationModel } from "../../DB/models/index.model.js";
import { uploadBufferToCloud, deleteFromCloud } from "../../common/utils/cloudinary.js";

const router = Router();
router.use(userAuth, authorize("farmer"));

const PRICE_RANGE_PERCENT = 0.20;
const LOW_STOCK_THRESHOLD = 10;
const MIN_LISTING_QTY = 500;

async function checkStockAndNotify(crop) {
  const farmerId = crop.farmer;
  const name = crop.name;

  if (crop.quantity === 0 && crop.status !== "sold_out") {
    crop.status = "sold_out";
    await crop.save();
    await NotificationModel.create({
      user: farmerId,
      type: "product_sold_out",
      title: "Product Fully Sold Out",
      body: `Your listing of "${name}" has been fully sold out and removed from the marketplace. List it again to sell more.`,
      data: { cropId: crop._id },
    });
    return;
  }

  if (crop.quantity > 0 && crop.quantity <= LOW_STOCK_THRESHOLD && !crop.lowStockNotified) {
    crop.lowStockNotified = true;
    await crop.save();
    await NotificationModel.create({
      user: farmerId,
      type: "low_stock",
      title: "Low Stock Alert",
      body: `Your listing of "${name}" is running low — only ${crop.quantity} ${crop.unit} remaining.`,
      data: { cropId: crop._id },
    });
  }

  if (crop.quantity > LOW_STOCK_THRESHOLD && crop.lowStockNotified) {
    crop.lowStockNotified = false;
    await crop.save();
  }
}

// POST /farmer/crops
router.post("/", uploadMultiple("images", 5), asyncHandler(async (req, res) => {
  const { description, quantity, pricePerUnit, unit, governorate, adminProductId, lat, lng } = req.body;

  if (!adminProductId) throw new AppError("You must select a product from the Admin Marketplace.", 400);

  const adminProd = await AdminProductModel.findById(adminProductId);
  if (!adminProd || !adminProd.isActive) throw new AppError("This product does not exist or is no longer active.", 404);

  // Allow relisting the same crop only if it has different specs (price or description differs)
  // This creates a new listing variation rather than blocking the farmer.
  // Check for an exact duplicate: same farmer, same adminProduct, same price, same description.
  const { description: incomingDesc, pricePerUnit: incomingPrice } = req.body;
  const existing = await FarmerCropModel.findOne({
    farmer: req.user._id,
    adminProduct: adminProductId,
    pricePerUnit: Number(incomingPrice),
    description: incomingDesc || "",
    status: { $ne: "rejected" },
  });
  if (existing) {
    throw new AppError(
      `You already have an identical listing for "${adminProd.name}" at this price and description. To add more stock, open that listing and use "Add Crop". To create a new variation, use a different price or description.`,
      409
    );
  }

  const qty = Number(quantity);
  if (qty < MIN_LISTING_QTY) throw new AppError(`Minimum listing quantity is ${MIN_LISTING_QTY} kg.`, 400);

  const officialMaxPrice = adminProd.officialPrice;
  const requestedPrice = Number(pricePerUnit);
  const minAllowed = Math.round(officialMaxPrice * (1 - PRICE_RANGE_PERCENT));
  const maxAllowed = Math.round(officialMaxPrice * (1 + PRICE_RANGE_PERCENT));

  if (requestedPrice > maxAllowed || requestedPrice < minAllowed) {
    throw new AppError(`Price must be between ${minAllowed} and ${maxAllowed} EGP.`, 400);
  }

  let images = [];
  if (req.files?.length) {
    images = await Promise.all(req.files.map(f => uploadBufferToCloud(f.buffer, "green_trade/crops")));
  }

  const crop = await FarmerCropModel.create({
    farmer: req.user._id,
    adminProduct: adminProductId,
    name: adminProd.name,
    description,
    quantity: qty,
    pricePerUnit: requestedPrice,
    officialMaxPrice,
    unit: unit || adminProd.unit || "kg",
    governorate,
    category: adminProd.category,
    images,
    location: lat && lng ? { type: "Point", coordinates: [parseFloat(lng), parseFloat(lat)] } : undefined,
    priceTiers: [{ pricePerUnit: requestedPrice, quantity: qty, description: description || "", listedAt: new Date() }],
  });

  await crop.populate("farmer", "userName email");
  successResponse(res, { message: "Crop listed successfully", data: crop, statusCode: 201 });
}));

// GET /farmer/crops
router.get("/", asyncHandler(async (req, res) => {
  const { page = 1, limit = 16, status } = req.query;
  const filter = { farmer: req.user._id };
  if (status) filter.status = status;

  const [crops, total] = await Promise.all([
    FarmerCropModel.find(filter)
      .populate("category", "name")
      .populate("adminProduct", "name officialPrice categoryName")
      .skip((page - 1) * limit).limit(Number(limit)).sort({ createdAt: -1 }),
    FarmerCropModel.countDocuments(filter),
  ]);

  successResponse(res, { message: "Crops fetched", data: { crops, total, pages: Math.ceil(total / limit) } });
}));

// GET /farmer/crops/analytics
router.get("/analytics", asyncHandler(async (req, res) => {
  const crops = await FarmerCropModel.find({ farmer: req.user._id });
  successResponse(res, { message: "Analytics", data: {
    totalCrops: crops.length,
    availableCrops: crops.filter(c => c.status === "available").length,
    totalOrders: crops.reduce((s, c) => s + c.totalOrders, 0),
  }});
}));

// GET /farmer/crops/:id
router.get("/:id", asyncHandler(async (req, res) => {
  const crop = await FarmerCropModel.findOne({ _id: req.params.id, farmer: req.user._id })
    .populate("category", "name")
    .populate("adminProduct", "name officialPrice categoryName");
  if (!crop) throw new AppError("Crop not found", 404);
  successResponse(res, { message: "Crop fetched", data: crop });
}));

// PATCH /farmer/crops/:id/add-stock
router.patch("/:id/add-stock", asyncHandler(async (req, res) => {
  const crop = await FarmerCropModel.findOne({ _id: req.params.id, farmer: req.user._id });
  if (!crop) throw new AppError("Crop not found", 404);

  const { addQuantity, priceOption, newPrice, description } = req.body;
  const qty = Number(addQuantity);
  if (!qty || qty <= 0) throw new AppError("addQuantity must be a positive number", 400);

  const validateNewPrice = (p) => {
    const officialPrice = crop.officialMaxPrice;
    if (!officialPrice) return;
    const min = Math.round(officialPrice * (1 - PRICE_RANGE_PERCENT));
    const max = Math.round(officialPrice * (1 + PRICE_RANGE_PERCENT));
    if (p < min || p > max) throw new AppError(`Price must be between ${min} and ${max} EGP.`, 400);
  };

  if (priceOption === "unified") {
    if (!newPrice) throw new AppError("newPrice is required", 400);
    const rp = Number(newPrice);
    validateNewPrice(rp);
    crop.pricePerUnit = rp;
    crop.quantity += qty;
    crop.priceTiers = [{ pricePerUnit: rp, quantity: crop.quantity, description: description || crop.description || "", listedAt: new Date() }];
  } else if (priceOption === "separate") {
    if (!newPrice) throw new AppError("newPrice is required", 400);
    const rp = Number(newPrice);
    validateNewPrice(rp);
    if (!crop.priceTiers || crop.priceTiers.length === 0) {
      crop.priceTiers = [{ pricePerUnit: crop.pricePerUnit, quantity: crop.quantity, description: crop.description || "", listedAt: crop.createdAt }];
    }
    crop.quantity += qty;
    if (crop.priceTiers.length >= 2) {
      crop.priceTiers[1].quantity += qty;
      crop.priceTiers[1].pricePerUnit = rp;
      if (description) crop.priceTiers[1].description = description;
    } else {
      crop.priceTiers.push({ pricePerUnit: rp, quantity: qty, description: description || "", listedAt: new Date() });
    }
  } else {
    crop.quantity += qty;
    if (crop.priceTiers?.length > 0) crop.priceTiers[0].quantity += qty;
  }

  if (crop.status === "sold_out" && crop.quantity > 0) {
    crop.status = "available";
    crop.lowStockNotified = false;
  }

  await crop.save();
  await checkStockAndNotify(crop);
  successResponse(res, { message: "Stock updated", data: crop });
}));

// PATCH /farmer/crops/:id
router.patch("/:id", asyncHandler(async (req, res) => {
  const crop = await FarmerCropModel.findOne({ _id: req.params.id, farmer: req.user._id });
  if (!crop) throw new AppError("Crop not found", 404);

  if (req.body.pricePerUnit !== undefined) {
    const rp = Number(req.body.pricePerUnit);
    const op = crop.officialMaxPrice;
    if (op) {
      const min = Math.round(op * (1 - PRICE_RANGE_PERCENT));
      const max = Math.round(op * (1 + PRICE_RANGE_PERCENT));
      if (rp < min || rp > max) throw new AppError(`Price must be between ${min} and ${max} EGP.`, 400);
    }
  }

  const allowed = ["description", "quantity", "pricePerUnit", "unit", "status", "governorate"];
  allowed.forEach(k => { if (req.body[k] !== undefined) crop[k] = req.body[k]; });
  await crop.save();
  await checkStockAndNotify(crop);
  successResponse(res, { message: "Crop updated", data: crop });
}));

// DELETE /farmer/crops/:id
router.delete("/:id", asyncHandler(async (req, res) => {
  const crop = await FarmerCropModel.findOne({ _id: req.params.id, farmer: req.user._id });
  if (!crop) throw new AppError("Crop not found", 404);
  await Promise.all(crop.images.map(img => img.public_id ? deleteFromCloud(img.public_id) : Promise.resolve()));
  await crop.deleteOne();
  successResponse(res, { message: "Crop deleted" });
}));

export default router;
