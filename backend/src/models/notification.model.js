const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: [
        "application_received",
        "application_status_changed",
        "job_approved",
        "job_rejected",
        "new_message",
        "profile_viewed",
        "interview_scheduled",
        "offer_received",
        "welcome",
        "general",
        "job_pending_review",
        "company_pending_review",
        "new_user_registered",
        "team_invite_received",
        "team_invite_accepted",
      ],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    data: { type: mongoose.Schema.Types.Mixed },
    link: { type: String },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);