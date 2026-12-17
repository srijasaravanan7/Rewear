const jwt = require("jsonwebtoken");
const User = require("../models/User");

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Access denied. No token provided."
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const user = await User.findById(decoded.userId).select("role isActive");

    if (!user) {
      return res.status(401).json({
        message: "Invalid or expired token"
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        message: "Your account is currently unavailable. Please contact support."
      });
    }

    req.user = {
      ...decoded,
      role: user.role || "user"
    };

    next();

  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
};

module.exports = authMiddleware;
