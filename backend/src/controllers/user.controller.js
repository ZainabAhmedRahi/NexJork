const User = require("../models/user.model");
const { cloudinary } = require("../config/cloudinary");
const { cache } = require("../config/redis");

// ─── Get User Profile ────────────────────────────
exports.getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .select("-password -passwordResetToken -emailVerificationToken")
      .lean();
    if (!user || !user.isActive) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

// ─── Update Profile ──────────────────────────────
exports.updateProfile = async (req, res, next) => {
  try {
    const allowedFields = [
      "name", "headline", "bio", "location", "phone", "website",
      "skills", "linkedin", "github", "portfolio", "emailNotifications",
    ];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    await cache.del(`user:${req.user._id}`);
    res.json({ success: true, data: user.toPublicJSON() });
  } catch (error) {
    next(error);
  }
};

// ─── Update Experience ───────────────────────────
exports.updateExperience = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { experience: req.body.experience },
      { new: true, runValidators: true }
    );
    res.json({ success: true, data: user.experience });
  } catch (error) {
    next(error);
  }
};

// ─── Update Education ─────────────────────────────
exports.updateEducation = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { education: req.body.education },
      { new: true, runValidators: true }
    );
    res.json({ success: true, data: user.education });
  } catch (error) {
    next(error);
  }
};

// ─── Upload Avatar ───────────────────────────────
exports.uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "No file uploaded" });

    const user = await User.findById(req.user._id);
    if (user.avatarPublicId) {
      await cloudinary.uploader.destroy(user.avatarPublicId).catch(() => {});
    }

    user.avatar = req.file.path;
    user.avatarPublicId = req.file.filename;
    await user.save();

    res.json({ success: true, avatar: user.avatar });
  } catch (error) {
    next(error);
  }
};

// ─── Upload Resume ───────────────────────────────
exports.uploadResume = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "No file uploaded" });

    const user = await User.findById(req.user._id);
    if (user.resumePublicId) {
      await cloudinary.uploader.destroy(user.resumePublicId, { resource_type: "raw" }).catch(() => {});
    }

    user.resumeUrl = req.file.path;
    user.resumePublicId = req.file.filename;
    await user.save();

    res.json({ success: true, resumeUrl: user.resumeUrl });
  } catch (error) {
    next(error);
  }
};

// ─── Get Saved Jobs ──────────────────────────────
exports.getSavedJobs = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: "savedJobs",
      match: { status: "active" },
      populate: { path: "company", select: "name logo slug" },
    });
    res.json({ success: true, data: user.savedJobs });
  } catch (error) {
    next(error);
  }
};
