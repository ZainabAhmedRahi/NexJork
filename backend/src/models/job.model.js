const mongoose = require("mongoose");
const slugify = require("slugify");

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String },
    description: { type: String, required: true, maxlength: 20000 },
    requirements: { type: String, maxlength: 10000 },
    responsibilities: { type: String, maxlength: 10000 },
    benefits: { type: String, maxlength: 5000 },

    company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    // Job Details
    type: {
      type: String,
      enum: ["full-time", "part-time", "contract", "freelance", "internship"],
      required: true,
    },
    workMode: {
      type: String,
      enum: ["onsite", "remote", "hybrid"],
      required: true,
    },
    experienceLevel: {
      type: String,
      enum: ["entry", "mid", "senior", "lead", "executive"],
      required: true,
    },
    category: { type: String, required: true },

    // Location
    location: {
      city: { type: String },
      country: { type: String },
      remote: { type: Boolean, default: false },
    },

    // Salary
    salary: {
      min: { type: Number },
      max: { type: Number },
      currency: { type: String, default: "USD" },
      period: { type: String, enum: ["hourly", "monthly", "yearly"], default: "yearly" },
      disclosed: { type: Boolean, default: true },
    },

    // Skills
    skills: [{ type: String }],
    tags: [{ type: String }],

    // Status
    status: {
      type: String,
      enum: ["draft", "pending", "active", "closed", "expired"],
      default: "pending",
    },

    // Dates
    expiresAt: { type: Date },

    // Stats
    views: { type: Number, default: 0 },
    applicationCount: { type: Number, default: 0 },

    // Application settings
    applicationEmail: { type: String },
    applicationUrl: { type: String },
    applicationDeadline: { type: Date },

    isFeatured: { type: Boolean, default: false },
    isUrgent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// ─── Indexes ──────────────────────────────────────
jobSchema.index({ slug: 1 });
jobSchema.index({ company: 1 });
jobSchema.index({ postedBy: 1 });
jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ category: 1 });
jobSchema.index({ type: 1, workMode: 1 });
jobSchema.index({ "location.city": 1, "location.country": 1 });
jobSchema.index({ title: "text", description: "text", skills: "text", tags: "text" });

// ─── Auto-generate slug ──────────────────────────
jobSchema.pre("save", async function (next) {
  if (!this.isModified("title") && this.slug) return next();
  const base = slugify(this.title, { lower: true, strict: true });
  this.slug = `${base}-${this._id.toString().slice(-6)}`;
  next();
});

// ─── Auto-expire ─────────────────────────────────
jobSchema.pre("save", function (next) {
  if (!this.expiresAt) {
    this.expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
  }
  next();
});

module.exports = mongoose.model("Job", jobSchema);
