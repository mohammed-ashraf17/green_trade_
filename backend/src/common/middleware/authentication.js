import { verifyToken } from "../utils/token/token.service.js";
import { UserModel } from "../../DB/models/user.model.js";
import { isTokenBlacklisted } from "../../DB/redis/redis.service.js";

export const authenticate = (prefix = "User") =>
  async (req, res, next) => {
    try {
      const authHeader = req.headers["auth"];
      if (!authHeader) return res.status(401).json({ message: "No authentication token provided" });

      const [tokenPrefix, token] = authHeader.split(" ");
      if (tokenPrefix !== prefix || !token) {
        return res.status(401).json({ message: "Invalid token format" });
      }

      // Check blacklist
      const blacklisted = await isTokenBlacklisted(token);
      if (blacklisted) return res.status(401).json({ message: "Token has been revoked" });

      const decoded = verifyToken(token);
      if (decoded.type === "refresh") {
        return res.status(401).json({ message: "Cannot use refresh token for access" });
      }

      const user = await UserModel.findById(decoded._id).select("-password -otp");
      if (!user) return res.status(401).json({ message: "User not found" });
      if (user.status === "suspended") return res.status(403).json({ message: "Your account has been suspended" });

      req.user = user;
      req.token = token;

      // Update lastSeen at most once per minute to reduce DB writes
      const now = Date.now();
      if (!user.lastSeen || now - new Date(user.lastSeen).getTime() > 60_000) {
        UserModel.findByIdAndUpdate(user._id, { lastSeen: new Date(now) }).catch(() => {});
      }

      next();
    } catch (err) {
      if (err.name === "TokenExpiredError") return res.status(401).json({ message: "Token expired" });
      if (err.name === "JsonWebTokenError") return res.status(401).json({ message: "Invalid token" });
      next(err);
    }
  };

// Alias for user auth
export const userAuth = authenticate("User");
export const adminAuth = authenticate("Admin");
