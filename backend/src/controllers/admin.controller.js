const User = require("../models/user.model");
const Job = require("../models/job.model");
const Company = require("../models/company.model");
const Application = require("../models/application.model");
const { createNotification } = require("../services/notification.service");
const { logActivity, getActivityLogs } = require("../services/activityLog.service");
const { cache } = require("../config/redis");

// Build a zero-filled { date: "YYYY-MM-DD", count }[] series for the last N days,
// merging in whatever real counts the aggregation found.
const buildDailySeries = (days, aggregateResults) => {
  const countByDate = new Map(aggregateResults.map((r) => [r._id, r.count]));
  const series = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10); // YYYY-MM-DD
    series.push({ date: key, count: countByDate.get(key) || 0 });
  }
  return series;
};

// ─── Dashboard Stats ──────────────────────────────
exports.getDashboardStats = async (req, res, next) => {
  try {
    const cacheKey = "admin:stats";
    const cached = await cache.get(cacheKey);
    if (cached) return res.json({ success: true, data: cached });

    const [
      totalUsers, totalJobs, totalCompanies, totalApplications,
      activeJobs, pendingJobs, pendingCompanies,
      newUsersToday, newJobsThisWeek,
    ] = await Promise.all([
      User.countDocuments(),
      Job.countDocuments(),
      Company.countDocuments(),
      Application.countDocuments(),
      Job.countDocuments({ status: "active" }),
      Job.countDocuments({ status: "pending" }),
      Company.countDocuments({ status: "pending" }),
      User.countDocuments({ createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }),
      Job.countDocuments({ createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } }),
    ]);

    // Role distribution
    const usersByRole = await User.aggregate([
      { $group: { _id: "$role", count: { $sum: 1 } } },
    ]);

    // Jobs by category (top 5)
    const jobsByCategory = await Job.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);

    // Signups & job postings over the last 14 days, for trend charts
    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
    const [signupsRaw, jobsPostedRaw] = await Promise.all([
      User.aggregate([
        { $match: { createdAt: { $gte: fourteenDaysAgo } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
      ]),
      Job.aggregate([
        { $match: { createdAt: { $gte: fourteenDaysAgo } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
      ]),
    ]);
    const signupsTrend = buildDailySeries(14, signupsRaw);
    const jobsTrend = buildDailySeries(14, jobsPostedRaw);

    const stats = {
      users: { total: totalUsers, newToday: newUsersToday, byRole: usersByRole },
      jobs: { total: totalJobs, active: activeJobs, pending: pendingJobs, newThisWeek: newJobsThisWeek, byCategory: jobsByCategory },
      companies: { total: totalCompanies, pending: pendingCompanies },
      applications: { total: totalApplications },
      trends: { signups: signupsTrend, jobsPosted: jobsTrend },
    };

    await cache.set(cacheKey, stats, 300);
    res.json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
};

// ─── Manage Users ─────────────────────────────────
exports.getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, role, q, isActive } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const filter = {};
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === "true";
    if (q) filter.$or = [{ name: new RegExp(q, "i") }, { email: new RegExp(q, "i") }];

    const [users, total] = await Promise.all([
      User.find(filter).select("-password").sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: users,
      pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
};

exports.toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    if (user.role === "admin") return res.status(403).json({ success: false, message: "Cannot deactivate admin" });

    user.isActive = !user.isActive;
    await user.save();

    await logActivity({
      actor: req.user,
      action: user.isActive ? "user_activated" : "user_deactivated",
      targetType: "User",
      targetId: user._id,
      targetLabel: user.name,
      message: `${req.user.name} ${user.isActive ? "activated" : "deactivated"} user "${user.name}"`,
      req,
    });

    res.json({ success: true, message: `User ${user.isActive ? "activated" : "deactivated"}`, isActive: user.isActive });
  } catch (error) {
    next(error);
  }
};

// ─── Manage Jobs ──────────────────────────────────
exports.getPendingJobs = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const [jobs, total] = await Promise.all([
      Job.find({ status: "pending" })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate("company", "name logo")
        .populate("postedBy", "name email")
        .lean(),
      Job.countDocuments({ status: "pending" }),
    ]);

    res.json({
      success: true,
      data: jobs,
      pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
};

exports.approveJob = async (req, res, next) => {
  try {
    const job = await Job.findByIdAndUpdate(req.params.id, { status: "active" }, { new: true })
      .populate("postedBy", "name");

    if (!job) return res.status(404).json({ success: false, message: "Job not found" });

    await createNotification(job.postedBy._id, {
      type: "job_approved",
      title: "Job approved!",
      message: `Your job "${job.title}" is now live and visible to candidates.`,
      link: `/jobs/${job.slug}`,
    });

    await cache.delPattern("jobs:list:*");

    await logActivity({
      actor: req.user,
      action: "job_approved",
      targetType: "Job",
      targetId: job._id,
      targetLabel: job.title,
      message: `${req.user.name} approved job "${job.title}"`,
      req,
    });

    res.json({ success: true, message: "Job approved and published", data: job });
  } catch (error) {
    next(error);
  }
};

exports.rejectJob = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const job = await Job.findByIdAndUpdate(req.params.id, { status: "rejected" }, { new: true })
      .populate("postedBy", "name");

    if (!job) return res.status(404).json({ success: false, message: "Job not found" });

    await createNotification(job.postedBy._id, {
      type: "job_rejected",
      title: "Job not approved",
      message: `Your job "${job.title}" was not approved. ${reason ? `Reason: ${reason}` : ""}`,
    });

    await logActivity({
      actor: req.user,
      action: "job_rejected",
      targetType: "Job",
      targetId: job._id,
      targetLabel: job.title,
      message: `${req.user.name} rejected job "${job.title}"${reason ? ` — ${reason}` : ""}`,
      req,
    });

    res.json({ success: true, message: "Job rejected", data: job });
  } catch (error) {
    next(error);
  }
};

exports.toggleFeatured = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ success: false, message: "Job not found" });
    job.isFeatured = !job.isFeatured;
    await job.save();
    await cache.delPattern("jobs:*");

    await logActivity({
      actor: req.user,
      action: "job_featured_toggled",
      targetType: "Job",
      targetId: job._id,
      targetLabel: job.title,
      message: `${req.user.name} ${job.isFeatured ? "featured" : "unfeatured"} job "${job.title}"`,
      req,
    });

    res.json({ success: true, isFeatured: job.isFeatured });
  } catch (error) {
    next(error);
  }
};

// ─── Manage Companies ────────────────────────────
exports.getPendingCompanies = async (req, res, next) => {
  try {
    const companies = await Company.find({ status: "pending" })
      .populate("owner", "name email")
      .sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: companies });
  } catch (error) {
    next(error);
  }
};

exports.approveCompany = async (req, res, next) => {
  try {
    const company = await Company.findByIdAndUpdate(
      req.params.id, { status: "approved", isVerified: true }, { new: true }
    ).populate("owner");

    if (!company) return res.status(404).json({ success: false, message: "Company not found" });

    await createNotification(company.owner._id, {
      type: "general",
      title: "Company approved!",
      message: `${company.name} has been verified. You can now post jobs.`,
    });

    await logActivity({
      actor: req.user,
      action: "company_approved",
      targetType: "Company",
      targetId: company._id,
      targetLabel: company.name,
      message: `${req.user.name} approved company "${company.name}"`,
      req,
    });

    res.json({ success: true, message: "Company approved", data: company });
  } catch (error) {
    next(error);
  }
};

exports.updateSubscription = async (req, res, next) => {
  try {
    const { plan, jobPostsLimit } = req.body;
    const planLimits = { free: 5, pro: 999, enterprise: 9999 };
    const company = await Company.findByIdAndUpdate(
      req.params.id,
      { plan, jobPostsLimit: jobPostsLimit || planLimits[plan] },
      { new: true }
    );
    if (!company) return res.status(404).json({ success: false, message: "Company not found" });

    await logActivity({
      actor: req.user,
      action: "company_subscription_updated",
      targetType: "Company",
      targetId: company._id,
      targetLabel: company.name,
      message: `${req.user.name} changed "${company.name}"'s plan to ${plan}`,
      meta: { plan, jobPostsLimit: company.jobPostsLimit },
      req,
    });

    res.json({ success: true, data: company });
  } catch (error) {
    next(error);
  }
};

// ─── Activity Logs ────────────────────────────────
exports.getActivityLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 25, action, actorRole } = req.query;
    const result = await getActivityLogs({ page, limit, action, actorRole });
    res.json({
      success: true,
      data: result.logs,
      pagination: { total: result.total, page: result.page, limit: parseInt(limit), totalPages: result.totalPages },
    });
  } catch (error) {
    next(error);
  }
};