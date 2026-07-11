const Application = require("../models/application.model");
const Job = require("../models/job.model");
const User = require("../models/user.model");
const Company = require("../models/company.model");
const { sendApplicationConfirmationEmail, sendNewApplicationEmail } = require("../services/email.service");
const { createNotification } = require("../services/notification.service");
const { logActivity } = require("../services/activityLog.service");
const { emitToUser } = require("../config/socket");

// Site admins, the job's original poster, and the job's company owner or
// "admin"-role teammates can manage its applicants; a "recruiter"-role
// teammate can only manage applicants for jobs they personally posted.
const canManageJobApplicants = async (job, user) => {
  if (user.role === "admin") return true;
  if (job.postedBy.toString() === user._id.toString()) return true;

  const company = await Company.findById(job.company).select("owner members");
  if (!company) return false;
  if (company.owner.toString() === user._id.toString()) return true;

  const member = company.members.find((m) => m.user.toString() === user._id.toString());
  return member?.role === "admin";
};

// ─── Apply to Job ────────────────────────────────
exports.applyToJob = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const { coverLetter } = req.body;

    const job = await Job.findById(jobId).populate("company");
    if (!job || job.status !== "active") {
      return res.status(404).json({ success: false, message: "Job not found or no longer active" });
    }

    const existingApp = await Application.findOne({ job: jobId, applicant: req.user._id });
    if (existingApp) {
      return res.status(400).json({ success: false, message: "You have already applied to this job" });
    }

    const applicant = await User.findById(req.user._id);
    const resumeUrl = req.file?.path || applicant.resumeUrl;
    if (!resumeUrl) {
      return res.status(400).json({ success: false, message: "Please upload a resume or add one to your profile" });
    }

    const application = await Application.create({
      job: jobId,
      applicant: req.user._id,
      company: job.company._id,
      coverLetter,
      resumeUrl,
      resumePublicId: req.file?.filename,
      statusHistory: [{ status: "applied", changedBy: req.user._id }],
    });

    await Job.findByIdAndUpdate(jobId, { $inc: { applicationCount: 1 } });

    // Notify applicant
    await createNotification(req.user._id, {
      type: "application_received",
      title: "Application Submitted",
      message: `Your application for ${job.title} at ${job.company.name} was sent successfully.`,
      link: `/dashboard/applications`,
    });

    // Notify employer
    await createNotification(job.postedBy, {
      type: "application_received",
      title: "New Application",
      message: `${applicant.name} applied for ${job.title}`,
      data: { applicationId: application._id },
      link: `/employer/jobs/${jobId}/applications`,
    });

    emitToUser(job.postedBy.toString(), "new:application", {
      applicationId: application._id,
      jobTitle: job.title,
      applicantName: applicant.name,
    });

    // Send emails
    try { await sendApplicationConfirmationEmail(applicant, job); } catch(e) {}
    try { await sendNewApplicationEmail(job, applicant); } catch(e) {}

    await logActivity({
      actor: req.user,
      action: "application_submitted",
      targetType: "Application",
      targetId: application._id,
      targetLabel: `${applicant.name} → ${job.title}`,
      message: `${applicant.name} applied for "${job.title}" at ${job.company.name}`,
      req,
    });

    res.status(201).json({ success: true, data: application, message: "Application submitted successfully!" });
  } catch (error) {
    next(error);
  }
};

// ─── Get My Applications ─────────────────────────
exports.getMyApplications = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const filter = { applicant: req.user._id };
    if (status) filter.status = status;

    const [applications, total] = await Promise.all([
      Application.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate("job", "title slug type workMode salary location")
        .populate("company", "name logo slug")
        .lean(),
      Application.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: applications,
      pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Get Job Applicants (Employer) ───────────────
exports.getJobApplicants = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const { page = 1, limit = 20, status, sort = "-createdAt" } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ success: false, message: "Job not found" });

    if (!(await canManageJobApplicants(job, req.user))) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    const filter = { job: jobId };
    if (status) filter.status = status;

    const [applications, total] = await Promise.all([
      Application.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limitNum)
        .populate("applicant", "name email avatar headline skills location resumeUrl")
        .lean(),
      Application.countDocuments(filter),
    ]);

    // Mark as read
    await Application.updateMany({ job: jobId, isRead: false }, { isRead: true });

    res.json({
      success: true,
      data: applications,
      pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Update Application Status ───────────────────
exports.updateApplicationStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, note } = req.body;

    const application = await Application.findById(id).populate("job").populate("applicant");
    if (!application) return res.status(404).json({ success: false, message: "Application not found" });

    if (!(await canManageJobApplicants(application.job, req.user))) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    application.status = status;
    application.statusHistory.push({ status, changedBy: req.user._id, note });
    await application.save();

    // Notify applicant
    const statusMessages = {
      shortlisted: "You've been shortlisted!",
      interview_scheduled: "An interview has been scheduled.",
      offer_extended: "You've received a job offer!",
      rejected: "Your application status has been updated.",
      hired: "Congratulations! You've been hired!",
    };

    if (statusMessages[status]) {
      await createNotification(application.applicant._id, {
        type: "application_status_changed",
        title: `Application Update: ${application.job.title}`,
        message: statusMessages[status],
        link: `/dashboard/applications`,
      });

      emitToUser(application.applicant._id.toString(), "application:status", {
        applicationId: application._id,
        status,
        jobTitle: application.job.title,
      });
    }

    await logActivity({
      actor: req.user,
      action: "application_status_changed",
      targetType: "Application",
      targetId: application._id,
      targetLabel: `${application.applicant.name} → ${application.job.title}`,
      message: `${req.user.name} changed ${application.applicant.name}'s application for "${application.job.title}" to ${status}`,
      meta: { status, note },
      req,
    });

    res.json({ success: true, data: application, message: "Status updated successfully" });
  } catch (error) {
    next(error);
  }
};

// ─── Withdraw Application ────────────────────────
exports.withdrawApplication = async (req, res, next) => {
  try {
    const application = await Application.findOne({ _id: req.params.id, applicant: req.user._id });
    if (!application) return res.status(404).json({ success: false, message: "Application not found" });

    if (["hired", "rejected"].includes(application.status)) {
      return res.status(400).json({ success: false, message: "Cannot withdraw this application" });
    }

    application.status = "withdrawn";
    application.statusHistory.push({ status: "withdrawn", changedBy: req.user._id });
    await application.save();
    await Job.findByIdAndUpdate(application.job, { $inc: { applicationCount: -1 } });

    res.json({ success: true, message: "Application withdrawn" });
  } catch (error) {
    next(error);
  }
};