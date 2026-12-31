const jwt = require("jsonwebtoken");
const User = require("../models/User");

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        message: "Invalid token",
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );
      if (decoded.purpose || !decoded.userId) return res.status(401).json({ message: "Invalid token" });

    const user = await User.findById(decoded.userId).select("+passwordVersion email emailVerified onboardingStage").lean();
    if (!user || (decoded.passwordVersion || 0) !== (user.passwordVersion || 0)) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
    if (user.onboardingStage === "email" && !user.emailVerified &&
        !["/api/auth/send-email-otp", "/api/auth/verify-email-otp", "/api/auth/onboarding-email"].includes(req.originalUrl.split("?")[0]) &&
        !((req.method === "DELETE" && req.originalUrl.split("?")[0] === "/api/auth/account") ||
          (req.method === "POST" && ["/api/auth/account/deletion-code","/api/auth/account/verify-deletion"].includes(req.originalUrl.split("?")[0])))) {
      return res.status(403).json({ message: "Confirm your email to continue onboarding." });
    }

    req.user = { ...decoded, email: user.email, emailVerified: user.emailVerified === true };

    next();

  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};

module.exports = authMiddleware;
