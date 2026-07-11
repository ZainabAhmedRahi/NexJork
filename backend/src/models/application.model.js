const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    applicant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },

    // Application data
    coverLetter: { type: String, maxlength: 5000 },
    resumeUrl: { type: String },
    resumePublicId: { type: String },

    // Status tracking
    status: {
      type: String,
      enum: [
        "applied",
        "under_review",
        "shortlisted",
        "interview_scheduled",
        "interviewed",
        "offer_extended",
        "hired",
        "rejected",
        "withdrawn",
      ],
      default: "applied",
    },

    // Timeline
    statusHistory: [
      {
        status: String,
        changedAt: { type: Date, default: Date.now },
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        note: String,
      },
    ],

    // Interview
    interviewDate: { type: Date },
    interviewType: { type: String, enum: ["video", "phone", "onsite"] },
    interviewNotes: { type: String },

    // Employer notes (not visible to applicant)
    employerNotes: { type: String, select: false },

    // Rating by employer
    rating: { type: Number, min: 1, max: 5 },

    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// ─── Indexes ──────────────────────────────────────
applicationSchema.index({ job: 1, applicant: 1 }, { unique: true });
applicationSchema.index({ applicant: 1, status: 1 });
applicationSchema.index({ company: 1, status: 1 });
applicationSchema.index({ job: 1, status: 1 });

module.exports = mongoose.model("Application", applicationSchema);
