const express = require("express");
const crypto = require("crypto");
const router = express.Router();
const nodemailer = require("nodemailer");
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const authMiddleware = require("../middleware/authMiddleware");

const RESET_CODE_TTL_MS = 15 * 60 * 1000;
const RESET_REQUEST_COOLDOWN_MS = 60 * 1000;
const MAX_RESET_ATTEMPTS = 5;

const GENERIC_RESET_MESSAGE =
  "If an account exists with that email address, a password reset code has been sent.";

const INVALID_RESET_MESSAGE =
  "This reset code is invalid or has expired. Please request a new one.";

// SIGNUP API
router.post("/signup", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const phone = String(req.body.phone || "").trim();
    const password = String(req.body.password || "");
    const termsAccepted = Boolean(req.body.termsAccepted);

    if (!name || !email || !phone || !password) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters long"
      });
    }

    if (!termsAccepted) {
      return res.status(400).json({
        message: "You must agree to the Terms and Privacy Policy to continue"
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        message: "User with this email already exists"
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      name,
      email,
      phone,
      password: hashedPassword,
      termsAcceptedAt: new Date()
    });

    await newUser.save();

    res.status(201).json({
      message: "Account created successfully"
    });

  } catch (error) {
    res.status(500).json({
      message: "Server error"
    });
  }
});

// LOGIN API
router.post("/login", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!email || !password) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({
        message: "Invalid email or password"
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        message: "Your account is currently unavailable. Please contact support."
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      { userId: user._id, role: user.role || "user" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(200).json({
      message: "Login successful",
      token: token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role || "user",
        createdAt: user.createdAt
      }
    });

  } catch (error) {
    res.status(500).json({
      message: "Server error"
    });
  }
});

// GET LOGGED-IN USER PROFILE
router.get("/profile", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.status(200).json({
      user
    });

  } catch (error) {
    res.status(500).json({
      message: "Server error"
    });
  }
});

// UPDATE OWN PROFILE (name/phone only)
router.put("/profile", authMiddleware, async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const phone = String(req.body.phone || "").trim();

    if (!name || !phone) {
      return res.status(400).json({
        message: "Name and phone number are required"
      });
    }

    if (name.length < 2 || name.length > 60) {
      return res.status(400).json({
        message: "Name must be between 2 and 60 characters"
      });
    }

    if (!/^[0-9+()\-\s]{7,20}$/.test(phone)) {
      return res.status(400).json({
        message: "Please enter a valid phone number"
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { name, phone },
      { new: true, runValidators: true }
    ).select("-password -resetPasswordToken -resetPasswordExpires -resetPasswordAttempts -resetPasswordRequestedAt");

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.status(200).json({
      message: "Profile updated successfully",
      user
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to update your profile right now"
    });
  }
});

// CHANGE OWN PASSWORD
router.put("/change-password", authMiddleware, async (req, res) => {
  try {
    const currentPassword = String(req.body.currentPassword || "");
    const newPassword = String(req.body.newPassword || "");
    const confirmPassword = String(req.body.confirmPassword || "");

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        message: "Current password, new password, and confirmation are required"
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "New password must be at least 8 characters long"
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        message: "New passwords do not match"
      });
    }

    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);

    if (!isMatch) {
      return res.status(400).json({
        message: "Current password is incorrect"
      });
    }

    const sameAsOld = await bcrypt.compare(newPassword, user.password);
    if (sameAsOld) {
      return res.status(400).json({
        message: "Please choose a new password different from your current password"
      });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.status(200).json({
      message: "Password changed successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to change your password right now"
    });
  }
});

function generateResetCode() {
  return String(crypto.randomInt(100000, 1000000));
}

function hashResetCode(email, code) {
  const secret = process.env.RESET_TOKEN_SECRET || process.env.JWT_SECRET;

  return crypto
    .createHmac("sha256", secret)
    .update(`${String(email).trim().toLowerCase()}:${String(code).trim()}`)
    .digest("hex");
}

function hasMailConfig() {
  return Boolean(
    process.env.SMTP_HOST &&
    process.env.SMTP_PORT &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS &&
    process.env.MAIL_FROM
  );
}

function createMailTransporter() {
  const port = Number(process.env.SMTP_PORT);

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure:
      String(process.env.SMTP_SECURE || "").toLowerCase() === "true" ||
      port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

async function sendResetCodeEmail({ email, name, code }) {
  if (!hasMailConfig()) {
    const error = new Error("Password reset email is not configured");
    error.code = "MAIL_NOT_CONFIGURED";
    throw error;
  }

  const transporter = createMailTransporter();
  const appName = process.env.APP_NAME || "ReWear";

  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject: `${appName} password reset code`,
    text:
      `Hi ${name || "there"},\n\n` +
      `Your ${appName} password reset code is: ${code}\n\n` +
      "This code expires in 15 minutes. If you did not request a password reset, you can ignore this email.\n",
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #2f2438;">
        <p>Hi ${name || "there"},</p>
        <p>Your ${process.env.APP_NAME || "ReWear"} password reset code is:</p>
        <p style="font-size: 28px; font-weight: 700; letter-spacing: 4px; color: #7d4f8f;">${code}</p>
        <p>This code expires in 15 minutes.</p>
        <p>If you did not request a password reset, you can ignore this email.</p>
      </div>
    `
  });
}

function clearResetFields(user) {
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  user.resetPasswordAttempts = 0;
  user.resetPasswordRequestedAt = undefined;
}

// FORGOT PASSWORD - SEND RESET CODE
router.post("/forgot-password", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();

    if (!email) {
      return res.status(400).json({
        message: "Email is required"
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address"
      });
    }

    const user = await User.findOne({ email });

    // Do not reveal whether the account exists.
    if (!user) {
      return res.status(200).json({
        message: GENERIC_RESET_MESSAGE
      });
    }

    const now = Date.now();

    if (
      user.resetPasswordRequestedAt &&
      now - user.resetPasswordRequestedAt.getTime() < RESET_REQUEST_COOLDOWN_MS
    ) {
      return res.status(200).json({
        message: GENERIC_RESET_MESSAGE
      });
    }

    const code = generateResetCode();

    user.resetPasswordToken = hashResetCode(email, code);
    user.resetPasswordExpires = new Date(now + RESET_CODE_TTL_MS);
    user.resetPasswordAttempts = 0;
    user.resetPasswordRequestedAt = new Date(now);

    await user.save();

    try {
      await sendResetCodeEmail({
        email: user.email,
        name: user.name,
        code
      });
    } catch (mailError) {
      clearResetFields(user);
      await user.save();

      if (mailError.code === "MAIL_NOT_CONFIGURED") {
        return res.status(503).json({
          message:
            "Password reset email is not configured right now. Please contact the administrator."
        });
      }

      return res.status(503).json({
        message:
          "We could not send the password reset email right now. Please try again later."
      });
    }

    res.status(200).json({
      message: GENERIC_RESET_MESSAGE
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to process password reset request right now"
    });
  }
});

// RESET PASSWORD
router.post("/reset-password", async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const code = String(req.body.code || "").trim();
    const newPassword = String(req.body.newPassword || "");
    const confirmPassword = String(req.body.confirmPassword || "");

    if (!email || !code || !newPassword || !confirmPassword) {
      return res.status(400).json({
        message: "Email, reset code, and new password are required"
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address"
      });
    }

    if (!/^\d{6}$/.test(code)) {
      return res.status(400).json({
        message: INVALID_RESET_MESSAGE
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "New password must be at least 8 characters long"
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        message: "Passwords do not match"
      });
    }

    const user = await User.findOne({ email });

    if (
      !user ||
      !user.resetPasswordToken ||
      !user.resetPasswordExpires ||
      user.resetPasswordExpires.getTime() < Date.now()
    ) {
      if (user && user.resetPasswordExpires && user.resetPasswordExpires.getTime() < Date.now()) {
        clearResetFields(user);
        await user.save();
      }

      return res.status(400).json({
        message: INVALID_RESET_MESSAGE
      });
    }

    if ((user.resetPasswordAttempts || 0) >= MAX_RESET_ATTEMPTS) {
      clearResetFields(user);
      await user.save();

      return res.status(400).json({
        message: INVALID_RESET_MESSAGE
      });
    }

    const submittedHash = hashResetCode(email, code);
    const storedHash = String(user.resetPasswordToken);
    const hashesMatch =
      storedHash.length === submittedHash.length &&
      crypto.timingSafeEqual(
        Buffer.from(storedHash, "hex"),
        Buffer.from(submittedHash, "hex")
      );

    if (!hashesMatch) {
      user.resetPasswordAttempts = (user.resetPasswordAttempts || 0) + 1;

      if (user.resetPasswordAttempts >= MAX_RESET_ATTEMPTS) {
        clearResetFields(user);
      }

      await user.save();

      return res.status(400).json({
        message: INVALID_RESET_MESSAGE
      });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    clearResetFields(user);

    await user.save();

    res.status(200).json({
      message: "Password reset successful. You can now sign in with your new password."
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to reset password right now"
    });
  }
});

module.exports = router;
