import { asyncHandler } from "../../common/middleware/errorHandler.js";
import { successResponse } from "../../common/utils/successes_response/succsses.response.js";
import * as userService from "./user.service.js";

export const signUp = asyncHandler(async (req, res) => {
  const result = await userService.signUpService({ body: req.body, file: req.file });
  successResponse(res, { message: result.message, data: result, statusCode: 201 });
});

export const confirmEmail = asyncHandler(async (req, res) => {
  const result = await userService.confirmEmailService(req.body);
  successResponse(res, { message: result.message, data: result });
});

export const resendOtp = asyncHandler(async (req, res) => {
  const result = await userService.resendOtpService(req.body);
  successResponse(res, { message: result.message });
});

export const signIn = asyncHandler(async (req, res) => {
  const result = await userService.signInService(req.body);
  successResponse(res, { message: "Signed in successfully", data: result });
});

export const refreshToken = asyncHandler(async (req, res) => {
  const [prefix, token] = (req.headers["auth"] || "").split(" ");
  const result = await userService.refreshTokenService({ token, prefix });
  successResponse(res, { message: "Token refreshed", data: result });
});

export const logout = asyncHandler(async (req, res) => {
  await userService.logoutService({ token: req.token });
  successResponse(res, { message: "Logged out successfully" });
});

export const forgetPassword = asyncHandler(async (req, res) => {
  const result = await userService.forgetPasswordService(req.body);
  successResponse(res, { message: result.message });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await userService.resetPasswordService(req.body);
  successResponse(res, { message: result.message });
});

export const signUpWithGmail = asyncHandler(async (req, res) => {
  const result = await userService.googleAuthService(req.body);
  successResponse(res, { message: "Google auth successful", data: result, statusCode: 200 });
});

export const getProfile = asyncHandler(async (req, res) => {
  const user = await userService.getProfileService(req.user._id);
  successResponse(res, { message: "Profile fetched", data: user });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await userService.updateProfileService({ userId: req.user._id, body: req.body, files: req.files });
  successResponse(res, { message: "Profile updated", data: user });
});

export const updatePassword = asyncHandler(async (req, res) => {
  const result = await userService.updatePasswordService({ userId: req.user._id, ...req.body });
  successResponse(res, { message: result.message });
});

export const shareProfile = asyncHandler(async (req, res) => {
  const user = await userService.shareProfileService(req.params.userId);
  successResponse(res, { message: "Profile fetched", data: user });
});
