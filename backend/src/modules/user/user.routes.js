import { Router } from "express";
import { uploadFields, uploadSingle } from "../../common/middleware/multer.js";
import { userAuth } from "../../common/middleware/authentication.js";
import * as userController from "./user.controller.js";

const router = Router();

// Auth
router.post("/signUp", uploadSingle("avatar"), userController.signUp);
router.patch("/Confirme-Email", userController.confirmEmail);
router.post("/resend-Otp", userController.resendOtp);
router.post("/signIn", userController.signIn);
router.get("/refresh-token", userController.refreshToken);
router.post("/logout", userAuth, userController.logout);

// Social auth
router.post("/signUp/gmail", userController.signUpWithGmail);

// Password
router.patch("/forget-password", userController.forgetPassword);
router.patch("/reset-password", userController.resetPassword);

// Profile (protected)
router.get("/Profile", userAuth, userController.getProfile);
router.patch(
  "/update-Profile",
  userAuth,
  uploadFields([{ name: "profilePicture", maxCount: 1 }, { name: "coverPicture", maxCount: 5 }]),
  userController.updateProfile
);
router.patch("/update-Password", userAuth, userController.updatePassword);
router.get("/share-Profile/:userId", userController.shareProfile);

export default router;
