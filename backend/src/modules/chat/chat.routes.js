import { Router } from "express";
import { userAuth } from "../../common/middleware/authentication.js";
import { asyncHandler, AppError } from "../../common/middleware/errorHandler.js";
import { successResponse } from "../../common/utils/successes_response/succsses.response.js";
import { ChatModel, MessageModel, NotificationModel } from "../../DB/models/index.model.js";
import { UserModel } from "../../DB/models/user.model.js";
import { uploadSingle } from "../../common/middleware/multer.js";
import { uploadBufferToCloud } from "../../common/utils/cloudinary.js";
import { FarmerCropModel } from "../../DB/models/farmerCrop.model.js";

const router = Router();
router.use(userAuth);

// POST /chats - start or get chat
router.post("/", asyncHandler(async (req, res) => {
  const { receiverId } = req.body;
  if (!receiverId) throw new AppError("receiverId is required", 400);
  if (receiverId === req.user._id.toString()) throw new AppError("Cannot chat with yourself", 400);

  let chat = await ChatModel.findOne({
    participants: { $all: [req.user._id, receiverId] },
  }).populate("participants", "userName profilePicture role lastSeen").populate("lastMessage");

  if (!chat) {
    chat = await ChatModel.create({ participants: [req.user._id, receiverId] });
    await chat.populate("participants", "userName profilePicture role lastSeen");
  }

  successResponse(res, { message: "Chat ready", data: chat });
}));

// GET /chats
router.get("/", asyncHandler(async (req, res) => {
  const chats = await ChatModel.find({ participants: req.user._id })
    .populate("participants", "userName profilePicture role lastSeen status")
    .populate({
      path: "lastMessage",
      populate: { path: "sender", select: "userName _id" },
    })
    .sort({ lastMessageAt: -1 });

  // Attach unread count per chat for the current user
  const chatsWithUnread = await Promise.all(
    chats.map(async (chat) => {
      const unreadCount = await MessageModel.countDocuments({
        chat: chat._id,
        sender: { $ne: req.user._id },
        isRead: false,
        isDeleted: { $ne: true },
      });
      const obj = chat.toObject();
      obj.unreadCount = unreadCount;
      return obj;
    })
  );

  successResponse(res, { message: "Chats fetched", data: chatsWithUnread });
}));

export default router;
