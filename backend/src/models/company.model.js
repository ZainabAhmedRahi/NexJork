const mongoose = require("mongoose");
const slugify = require("slugify");

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, unique: true },
    description: { type: String, maxlength: 5000 },
    industry: { type: String, required: true },
    size: {
      type: String,
      enum: ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"],
    },
    founded: { type: Number },
    website: { type: String },
    email: { type: String },
    phone: { type: String },
    location: {
      city: String,
      country: String,
      address: String,
    },

    logo: { type: String },
    logoPublicId: { type: String },
    coverImage: { type: String },

    socialLinks: {
      linkedin: String,
      twitter: String,
      facebook: String,
    },

    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    members: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        role: { type: String, enum: ["admin", "recruiter"], default: "recruiter" },
        joinedAt: { type: Date, default: Date.now },
      },
    ],

    // Pending team invites (by email — works even if the invitee doesn't
    // have an account yet; they just need to register/log in with the
    // invited address before accepting).
    invites: [
      {
        email: { type: String, required: true, lowercase: true, trim: true },
        role: { type: String, enum: ["admin", "recruiter"], default: "recruiter" },
        token: { type: String, required: true },
        invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        status: {
          type: String,
          enum: ["pending", "accepted", "revoked", "expired"],
          default: "pending",
        },
        expiresAt: { type: Date, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],

    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },

    // Subscription
    plan: { type: String, enum: ["free", "pro", "enterprise"], default: "free" },
    jobPostsLimit: { type: Number, default: 5 },
    jobPostsUsed: { type: Number, default: 0 },

    // Billing — real Stripe integration (test mode). We never touch raw
    // card data at all; Stripe's hosted Checkout page collects it.
    stripeCustomerId: { type: String },
    stripeSubscriptionId: { type: String },
    stripeSubscriptionStatus: { type: String }, // active, canceled, past_due, etc.

    totalJobs: { type: Number, default: 0 },
    totalHires: { type: Number, default: 0 },

    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// ─── Indexes ──────────────────────────────────────
companySchema.index({ owner: 1 });
companySchema.index({ status: 1 });
companySchema.index({ "invites.token": 1 });
companySchema.index({ name: "text", description: "text" });

// ─── Auto-generate slug ──────────────────────────
companySchema.pre("save", async function (next) {
  if (!this.isModified("name")) return next();
  let slug = slugify(this.name, { lower: true, strict: true });
  const existing = await this.constructor.findOne({ slug });
  if (existing && existing._id.toString() !== this._id.toString()) {
    slug = `${slug}-${Date.now()}`;
  }
  this.slug = slug;
  next();
});

module.exports = mongoose.model("Company", companySchema);