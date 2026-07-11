const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../models/user.model");
const { sendWelcomeEmail, sendPasswordResetEmail, sendVerificationEmail } = require("../services/email.service");
const { createNotification, notifyAdmins } = require("../services/notification.service");
const { logActivity } = require("../services/activityLog.service");
const logger = require("../config/logger");

// ─── Token Helpers ───────────────────────────────
const signToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });

const sendTokenResponse = (user, statusCode, res) => {
  const token = signToken(user._id, user.role);
  res.status(statusCode).json({
    success: true,
    token,
    user: user.toPublicJSON(),
  });
};

// ─── Register ────────────────────────────────────
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "Email already registered" });
    }

    const allowedRoles = ["jobseeker", "employer"];
    const userRole = allowedRoles.includes(role) ? role : "jobseeker";

    const user = await User.create({ name, email, password, role: userRole });

    // Send verification email
    const verifyToken = user.createEmailVerificationToken();
    await user.save({ validateBeforeSave: false });
    const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${verifyToken}`;
    try { await sendVerificationEmail(user, verifyUrl); } catch(e) {}
    try { await sendWelcomeEmail(user); } catch(e) {}

    await createNotification(user._id, {
      type: "welcome",
      title: "Welcome to NexJork!",
      message: `Hello ${user.name}, your account has been created successfully.`,
    });

    await notifyAdmins({
      type: "new_user_registered",
      title: "New user registered",
      message: `${user.name} (${user.email}) just signed up as a ${userRole}.`,
      link: "/admin?tab=users",
      data: { userId: user._id },
    });

    await logActivity({
      actor: user,
      action: "user_registered",
      targetType: "User",
      targetId: user._id,
      targetLabel: user.name,
      message: `${user.name} registered as a ${userRole}`,
      req,
    });

    sendTokenResponse(user, 201, res);
  } catch (error) {
    logger.error("Register error:", error);
    next(error);
  }
};

// ─── Login ───────────────────────────────────────
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");
    if (!user || !user.password) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: "Account has been deactivated" });
    }

    user.lastLoginAt = Date.now();
    await user.save({ validateBeforeSave: false });

    await logActivity({
      actor: user,
      action: "user_login",
      targetType: "User",
      targetId: user._id,
      targetLabel: user.name,
      message: `${user.name} logged in`,
      req,
    });

    sendTokenResponse(user, 200, res);
  } catch (error) {
    logger.error("Login error:", error);
    next(error);
  }
};

// ─── Google OAuth Callback ───────────────────────
exports.googleCallback = async (req, res) => {
  try {
    const token = signToken(req.user._id, req.user.role);
    res.redirect(`${process.env.CLIENT_URL}/auth/callback?token=${token}`);
  } catch (error) {
    res.redirect(`${process.env.CLIENT_URL}/auth/error`);
  }
};

// ─── Get Current User ────────────────────────────
exports.getMe = async (req, res) => {
  const user = await User.findById(req.user._id);
  res.json({ success: true, user: user.toPublicJSON() });
};

// ─── Forgot Password ─────────────────────────────
exports.forgotPassword = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user) {
      return res.status(200).json({ success: true, message: "If that email exists, a reset link was sent." });
    }

    const resetToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;
    await sendPasswordResetEmail(user, resetUrl);

    res.json({ success: true, message: "Password reset link sent to your email." });
  } catch (error) {
    logger.error("Forgot password error:", error);
    next(error);
  }
};

// ─── Reset Password ──────────────────────────────
exports.resetPassword = async (req, res, next) => {
  try {
    const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ success: false, message: "Invalid or expired reset token" });
    }

    user.password = req.body.password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

// ─── Verify Email ────────────────────────────────
exports.verifyEmail = async (req, res, next) => {
  try {
    const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");
    const user = await User.findOne({
      emailVerificationToken: hashedToken,
      emailVerificationExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ success: false, message: "Invalid or expired verification token" });
    }

    user.isVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    res.json({ success: true, message: "Email verified successfully!" });
  } catch (error) {
    next(error);
  }
};

// ─── Change Password ─────────────────────────────
exports.changePassword = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select("+password");
    const isMatch = await user.comparePassword(req.body.currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Current password is incorrect" });
    }
    user.password = req.body.newPassword;
    await user.save();
    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};