import { UserModel } from "../../DB/models/user.model.js";
import { hashPassword, comparePassword } from "../../common/utils/security/hash.security.js";
import { generateTokenPair, generateToken, verifyToken } from "../../common/utils/token/token.service.js";
import { sendEmail, generateOTP, otpEmailTemplate } from "../../common/utils/email/send.email.js";
import { uploadBufferToCloud, deleteFromCloud } from "../../common/utils/cloudinary.js";
import { setOTP, getOTP, delOTP, blacklistToken, isTokenBlacklisted } from "../../DB/redis/redis.service.js";
import { config } from "../../../config/config.service.js";
import { OAuth2Client } from "google-auth-library";
import { AppError } from "../../common/middleware/errorHandler.js";

const googleClient = new OAuth2Client(config.GOOGLE_CLIENT_ID);

// ── Sign Up ──────────────────────────────────────────────
export const signUpService = async ({ body, file }) => {
  const { email, password, cPassword, userName, phone, role, street, city, governorate, landMark } = body;

  if (password !== cPassword) throw new AppError("Passwords do not match", 400);

  const exists = await UserModel.findOne({ email });
  if (exists) throw new AppError("Email already registered", 409);

  const hashed = await hashPassword(password);

  let profilePicture = null;
  if (file) {
    profilePicture = await uploadBufferToCloud(file.buffer, "green_trade/avatars");
  }

  const user = await UserModel.create({
    userName,
    email,
    password: hashed,
    phone,
    role: role || "trader",
    profilePicture,
    address: { street, city, governorate, landMark },
    // NO otp stored in DB
  });

  // Generate OTP and store ONLY in Redis (10 minutes)
  const otp = generateOTP();
  await setOTP(`verify:${email}`, otp, 600);

  // Send confirmation email
  await sendEmail({
    to: email,
    subject: "Verify Your Green Trade Account",
    html: otpEmailTemplate(otp, "verify"),
  });

  return {
    message: "Account created. Please check your Gmail for the verification code.",
    user: { _id: user._id, email: user.email, userName: user.userName },
  };
};

// ── Confirm Email ─────────────────────────────────────────
export const confirmEmailService = async ({ email, otp }) => {
  const user = await UserModel.findOne({ email });
  if (!user) throw new AppError("User not found", 404);
  if (user.isConfirmed) throw new AppError("Email already confirmed", 400);

  // OTP ONLY from Redis — never from DB
  const storedOtp = await getOTP(`verify:${email}`);
  if (!storedOtp) throw new AppError("OTP expired. Please request a new one.", 400);
  if (storedOtp !== otp) throw new AppError("Invalid OTP", 400);

  await UserModel.findByIdAndUpdate(user._id, { isConfirmed: true });
  await delOTP(`verify:${email}`);

  return { message: "Email confirmed successfully", user: { _id: user._id, email: user.email } };
};

// ── Resend OTP ─────────────────────────────────────────────
export const resendOtpService = async ({ email, subject }) => {
  const user = await UserModel.findOne({ email });
  if (!user) throw new AppError("User not found", 404);

  const otp = generateOTP();
  const isReset = subject === "reset-password";
  const key = isReset ? `reset:${email}` : `verify:${email}`;
  await setOTP(key, otp, 600);

  await sendEmail({
    to: email,
    subject: isReset ? "Reset Your Password" : "Verify Your Email",
    html: otpEmailTemplate(otp, isReset ? "reset" : "verify"),
  });

  return { message: "OTP sent to your Gmail successfully" };
};

// ── Sign In ───────────────────────────────────────────────
export const signInService = async ({ email, password }) => {
  const user = await UserModel.findOne({ email });
  if (!user) throw new AppError("Invalid email or password", 401);
  if (!user.password) throw new AppError("Please sign in with your social account", 400);
  if (user.status === "suspended") {
    const reason = user.banReason ? ` Reason: ${user.banReason}` : "";
    throw new AppError(`Your account has been suspended by the admin.${reason}`, 403);
  }
  if (!user.isConfirmed) throw new AppError("Please verify your email first", 401);

  const valid = await comparePassword(password, user.password);
  if (!valid) throw new AppError("Invalid email or password", 401);

  const prefix = user.role === "admin" ? "Admin" : "User";
  const tokens = generateTokenPair({ _id: user._id, role: user.role, email: user.email });

  const userObj = user.toObject();
  delete userObj.password;

  return { user: userObj, access_token: tokens.access_token, refresh_token: tokens.refresh_token, prefix };
};

// ── Refresh Token ─────────────────────────────────────────
export const refreshTokenService = async ({ token, prefix }) => {
  const blacklisted = await isTokenBlacklisted(token);
  if (blacklisted) throw new AppError("Token revoked", 401);

  const decoded = verifyToken(token);
  if (decoded.type !== "refresh") throw new AppError("Invalid refresh token", 401);

  const user = await UserModel.findById(decoded._id);
  if (!user || user.status === "suspended") throw new AppError("Access denied", 401);

  const newPrefix = user.role === "admin" ? "Admin" : "User";
  const newToken = generateToken({ _id: user._id, role: user.role, email: user.email });

  return { access_token: newToken, prefix: newPrefix };
};

// ── Logout ────────────────────────────────────────────────
export const logoutService = async ({ token }) => {
  await blacklistToken(token, 86400);
  return { message: "Logged out successfully" };
};

// ── Forget Password ───────────────────────────────────────
export const forgetPasswordService = async ({ email }) => {
  const user = await UserModel.findOne({ email });
  if (!user) return { message: "If this email exists, a reset code has been sent to your Gmail" };

  const otp = generateOTP();
  // Store ONLY in Redis — never in DB
  await setOTP(`reset:${email}`, otp, 600);

  await sendEmail({ to: email, subject: "Reset Your Password", html: otpEmailTemplate(otp, "reset") });
  return { message: "If this email exists, a reset code has been sent to your Gmail" };
};

// ── Reset Password ────────────────────────────────────────
export const resetPasswordService = async ({ email, otp, newPassword, cPassword }) => {
  if (newPassword !== cPassword) throw new AppError("Passwords do not match", 400);

  const user = await UserModel.findOne({ email });
  if (!user) throw new AppError("User not found", 404);

  // OTP ONLY from Redis
  const storedOtp = await getOTP(`reset:${email}`);
  if (!storedOtp) throw new AppError("OTP expired. Please request a new one.", 400);
  if (storedOtp !== otp) throw new AppError("Invalid OTP", 400);

  const hashed = await hashPassword(newPassword);
  await UserModel.findByIdAndUpdate(user._id, { password: hashed });
  await delOTP(`reset:${email}`);

  return { message: "Password reset successfully" };
};

// ── Google Sign Up/In ─────────────────────────────────────
export const googleAuthService = async ({ idToken }) => {
  const ticket = await googleClient.verifyIdToken({ idToken, audience: config.GOOGLE_CLIENT_ID });
  const payload = ticket.getPayload();

  let user = await UserModel.findOne({ email: payload.email });
  if (!user) {
    user = await UserModel.create({
      userName: payload.name,
      email: payload.email,
      provider: "google",
      isConfirmed: true,
      profilePicture: { secure_url: payload.picture, public_id: null },
    });
  }

  if (user.status === "suspended") {
    const reason = user.banReason ? ` Reason: ${user.banReason}` : "";
    throw new AppError(`Your account has been suspended by the admin.${reason}`, 403);
  }

  const tokens = generateTokenPair({ _id: user._id, role: user.role, email: user.email });
  const userObj = user.toObject();
  delete userObj.password;

  return { user: userObj, access_token: tokens.access_token, refresh_token: tokens.refresh_token };
};

// ── Get Profile ───────────────────────────────────────────
export const getProfileService = async (userId) => {
  const user = await UserModel.findById(userId).select("-password -otp");
  if (!user) throw new AppError("User not found", 404);
  return user;
};

// ── Update Profile ────────────────────────────────────────
export const updateProfileService = async ({ userId, body, files }) => {
  const updates = {};

  if (body.userName) updates.userName = body.userName;
  if (body.phone) updates.phone = body.phone;
  if (body.city || body.street || body.governorate || body.landMark) {
    updates.address = {
      city: body.city,
      street: body.street,
      governorate: body.governorate,
      landMark: body.landMark,
    };
  }
  if (body.theme) updates.theme = body.theme;

  if (files?.profilePicture?.[0]) {
    const user = await UserModel.findById(userId);
    if (user?.profilePicture?.public_id) await deleteFromCloud(user.profilePicture.public_id);
    updates.profilePicture = await uploadBufferToCloud(files.profilePicture[0].buffer, "green_trade/avatars");
  }

  if (files?.coverPicture?.length) {
    updates.coverPicture = await Promise.all(
      files.coverPicture.map((f) => uploadBufferToCloud(f.buffer, "green_trade/covers"))
    );
  }

  const user = await UserModel.findByIdAndUpdate(userId, updates, { new: true }).select("-password -otp");
  return user;
};

// ── Update Password ───────────────────────────────────────
export const updatePasswordService = async ({ userId, oldPassword, newPassword, cPassword }) => {
  if (newPassword !== cPassword) throw new AppError("Passwords do not match", 400);

  const user = await UserModel.findById(userId);
  if (!user.password) throw new AppError("Social accounts cannot change password this way", 400);

  const valid = await comparePassword(oldPassword, user.password);
  if (!valid) throw new AppError("Current password is incorrect", 400);

  const hashed = await hashPassword(newPassword);
  await UserModel.findByIdAndUpdate(userId, { password: hashed });
  return { message: "Password updated successfully" };
};

// ── Share Profile ─────────────────────────────────────────
export const shareProfileService = async (userId) => {
  const user = await UserModel.findById(userId).select("userName email profilePicture role address createdAt");
  if (!user) throw new AppError("User not found", 404);
  return user;
};
