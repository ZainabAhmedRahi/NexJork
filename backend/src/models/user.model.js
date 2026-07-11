const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: {
      type: String,
      minlength: 8,
      select: false,
    },
    role: {
      type: String,
      enum: ["jobseeker", "employer", "admin"],
      default: "jobseeker",
    },
    avatar: { type: String, default: null },
    avatarPublicId: { type: String, default: null },

    // Profile
    headline: { type: String, maxlength: 220 },
    bio: { type: String, maxlength: 2000 },
    location: { type: String },
    phone: { type: String },
    website: { type: String },

    // Job Seeker fields
    skills: [{ type: String }],
    resumeUrl: { type: String },
    resumePublicId: { type: String },
    experience: [
      {
        title: String,
        company: String,
        location: String,
        startDate: Date,
        endDate: Date,
        current: { type: Boolean, default: false },
        description: String,
      },
    ],
    education: [
      {
        degree: String,
        school: String,
        field: String,
        startYear: Number,
        endYear: Number,
      },
    ],

    // Social Links
    linkedin: { type: String },
    github: { type: String },
    portfolio: { type: String },

    // Auth
    googleId: { type: String },
    authProvider: { type: String, enum: ["local", "google"], default: "local" },
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },

    // Password Reset
    passwordResetToken: String,
    passwordResetExpires: Date,

    // Email Verification
    emailVerificationToken: String,
    emailVerificationExpires: Date,

    // Saved jobs
    savedJobs: [{ type: mongoose.Schema.Types.ObjectId, ref: "Job" }],

    // Notifications preferences
    emailNotifications: { type: Boolean, default: true },

    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

// ─── Indexes ──────────────────────────────────────
userSchema.index({ role: 1 });
userSchema.index({ googleId: 1 });

// ─── Hash password before save ───────────────────
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  if (!this.password) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// ─── Methods ──────────────────────────────────────
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.createPasswordResetToken = function () {
  const resetToken = crypto.randomBytes(32).toString("hex");
  this.passwordResetToken = crypto.createHash("sha256").update(resetToken).digest("hex");
  this.passwordResetExpires = Date.now() + 60 * 60 * 1000; // 1 hour
  return resetToken;
};

userSchema.methods.createEmailVerificationToken = function () {
  const token = crypto.randomBytes(32).toString("hex");
  this.emailVerificationToken = crypto.createHash("sha256").update(token).digest("hex");
  this.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
  return token;
};

userSchema.methods.toPublicJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  delete obj.emailVerificationToken;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model("User", userSchema);