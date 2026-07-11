const mongoose = require("mongoose");

const activityLogSchema = new mongoose.Schema(
  {
    // Who performed the action (null for system-triggered events, e.g. auto-expiry)
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    actorName: { type: String }, // denormalized snapshot, survives actor deletion
    actorRole: { type: String, enum: ["jobseeker", "employer", "admin", "system"] },

    action: {
      type: String,
      required: true,
      enum: [
        "user_registered",
        "user_login",
        "user_activated",
        "user_deactivated",
        "job_created",
        "job_updated",
        "job_deleted",
        "job_approved",
        "job_rejected",
        "job_featured_toggled",
        "company_created",
        "company_approved",
        "company_subscription_updated",
        "application_submitted",
        "application_status_changed",
        "ai_job_match_requested",
        "ai_resume_feedback_requested",
        "team_member_invited",
        "team_invite_cancelled",
        "team_member_joined",
        "team_member_role_updated",
        "team_member_removed",
      ],
    },

    // What the action was performed on
    targetType: { type: String, enum: ["User", "Job", "Company", "Application", "CompanyInvite"] },
    targetId: { type: mongoose.Schema.Types.ObjectId },
    targetLabel: { type: String }, // e.g. job title, company name — for display without a populate

    message: { type: String, required: true }, // human-readable summary, e.g. "Zainab approved job 'Backend Engineer'"
    meta: { type: mongoose.Schema.Types.Mixed },
    ipAddress: { type: String },
  },
  { timestamps: true }
);

activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ action: 1, createdAt: -1 });
activityLogSchema.index({ actor: 1, createdAt: -1 });

module.exports = mongoose.model("ActivityLog", activityLogSchema);