const Job = require("../models/job.model");
const Company = require("../models/company.model");
const Application = require("../models/application.model");
const { cache } = require("../config/redis");
const { createNotification, notifyAdmins } = require("../services/notification.service");
const { logActivity } = require("../services/activityLog.service");
const { addJobExpiryJob } = require("../jobs/producers");
const logger = require("../config/logger");

// Site admins and the job's original poster can always manage it.
// Beyond that, a company's owner or an "admin"-role teammate can manage
// any job posted under that company; a "recruiter"-role teammate can
// only manage jobs they personally posted.
const canManageJob = async (job, user) => {
  if (user.role === "admin") return true;
  if (job.postedBy.toString() === user._id.toString()) return true;

  const company = await Company.findById(job.company).select("owner members");
  if (!company) return false;
  if (company.owner.toString() === user._id.toString()) return true;

  const member = company.members.find((m) => m.user.toString() === user._id.toString());
  return member?.role === "admin";
};

// ─── List Jobs (public) ──────────────────────────
exports.getJobs = async (req, res, next) => {
  try {
    const {
      q, category, type, workMode, experienceLevel,
      city, country, minSalary, maxSalary, skills,
      page = 1, limit = 20, sort = "-createdAt",
      isFeatured, isUrgent,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    // Cache key
    const cacheKey = `jobs:list:${JSON.stringify(req.query)}`;
    const cached = await cache.get(cacheKey);
    if (cached) return res.json(cached);

    // Build filter
    const filter = { status: "active", expiresAt: { $gt: new Date() } };
    if (q) filter.$text = { $search: q };
    if (category) filter.category = category;
    if (type) filter.type = type;
    if (workMode) filter.workMode = workMode;
    if (experienceLevel) filter.experienceLevel = experienceLevel;
    if (city) filter["location.city"] = new RegExp(city, "i");
    if (country) filter["location.country"] = new RegExp(country, "i");
    if (skills) {
      const skillArr = Array.isArray(skills) ? skills : skills.split(",");
      filter.skills = { $in: skillArr };
    }
    if (minSalary) filter["salary.min"] = { $gte: parseInt(minSalary) };
    if (maxSalary) filter["salary.max"] = { $lte: parseInt(maxSalary) };
    if (isFeatured === "true") filter.isFeatured = true;
    if (isUrgent === "true") filter.isUrgent = true;

    // Sort
    const sortOptions = {
      "-createdAt": { createdAt: -1 },
      createdAt: { createdAt: 1 },
      "-views": { views: -1 },
      salary: { "salary.min": 1 },
      "-salary": { "salary.max": -1 },
    };
    const sortObj = q ? { score: { $meta: "textScore" } } : (sortOptions[sort] || { createdAt: -1 });

    const [jobs, total] = await Promise.all([
      Job.find(filter)
        .select(q ? { score: { $meta: "textScore" } } : undefined)
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum)
        .populate("company", "name logo slug location isVerified")
        .lean(),
      Job.countDocuments(filter),
    ]);

    const response = {
      success: true,
      data: jobs,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
        hasMore: skip + jobs.length < total,
      },
    };

    await cache.set(cacheKey, response, 120); // Cache 2 min
    res.json(response);
  } catch (error) {
    next(error);
  }
};

// ─── Get Single Job ──────────────────────────────
exports.getJob = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const cacheKey = `job:${slug}`;
    const cached = await cache.get(cacheKey);
    if (cached) return res.json({ success: true, data: cached });

    const job = await Job.findOne({ slug, status: "active" })
      .populate("company", "name logo slug location website size industry isVerified")
      .populate("postedBy", "name avatar");

    if (!job) return res.status(404).json({ success: false, message: "Job not found" });

    // Increment views
    await Job.findByIdAndUpdate(job._id, { $inc: { views: 1 } });

    await cache.set(cacheKey, job, 300);
    res.json({ success: true, data: job });
  } catch (error) {
    next(error);
  }
};

// ─── Create Job ──────────────────────────────────
exports.createJob = async (req, res, next) => {
  try {
    const { companyId, ...jobData } = req.body;

    const company = await Company.findById(companyId);
    if (!company) return res.status(404).json({ success: false, message: "Company not found" });

    const isOwner = company.owner.toString() === req.user._id.toString();
    const isMember = company.members.some(m => m.user.toString() === req.user._id.toString());
    if (!isOwner && !isMember && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Not authorized to post for this company" });
    }

    // Check plan limits
    if (company.plan === "free" && company.jobPostsUsed >= company.jobPostsLimit) {
      return res.status(403).json({
        success: false,
        message: "Job post limit reached. Upgrade to Pro for unlimited posts.",
      });
    }

    const job = await Job.create({
      ...jobData,
      company: companyId,
      postedBy: req.user._id,
      status: req.user.role === "admin" ? "active" : "pending",
    });

    await Company.findByIdAndUpdate(companyId, { $inc: { jobPostsUsed: 1, totalJobs: 1 } });
    await addJobExpiryJob(job._id, job.expiresAt);
    await cache.delPattern("jobs:list:*");

    if (job.status === "pending") {
      await notifyAdmins({
        type: "job_pending_review",
        title: "New job pending review",
        message: `"${job.title}" at ${company.name} is awaiting approval.`,
        link: "/admin?tab=jobs",
        data: { jobId: job._id },
      });
    }

    await logActivity({
      actor: req.user,
      action: "job_created",
      targetType: "Job",
      targetId: job._id,
      targetLabel: job.title,
      message: `${req.user.name} posted job "${job.title}" at ${company.name}`,
      req,
    });

    res.status(201).json({ success: true, data: job, message: "Job posted successfully. Pending admin approval." });
  } catch (error) {
    next(error);
  }
};

// ─── Update Job ──────────────────────────────────
exports.updateJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ success: false, message: "Job not found" });

    if (!(await canManageJob(job, req.user))) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    const updatedJob = await Job.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true,
    });
    await cache.del(`job:${updatedJob.slug}`);
    await cache.delPattern("jobs:list:*");

    await logActivity({
      actor: req.user,
      action: "job_updated",
      targetType: "Job",
      targetId: updatedJob._id,
      targetLabel: updatedJob.title,
      message: `${req.user.name} updated job "${updatedJob.title}"`,
      req,
    });

    res.json({ success: true, data: updatedJob });
  } catch (error) {
    next(error);
  }
};

// ─── Delete Job ──────────────────────────────────
exports.deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ success: false, message: "Job not found" });

    if (!(await canManageJob(job, req.user))) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    await job.deleteOne();
    await cache.del(`job:${job.slug}`);
    await cache.delPattern("jobs:list:*");

    await logActivity({
      actor: req.user,
      action: "job_deleted",
      targetType: "Job",
      targetId: job._id,
      targetLabel: job.title,
      message: `${req.user.name} deleted job "${job.title}"`,
      req,
    });

    res.json({ success: true, message: "Job deleted successfully" });
  } catch (error) {
    next(error);
  }
};

// ─── Get My Company Jobs ─────────────────────────
// Shows every job posted for the caller's company workspace — not just
// the ones they personally posted — so teammates share visibility.
exports.getEmployerJobs = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    let filter;
    if (req.user.role === "admin") {
      // Site admins aren't tied to a company workspace — fall back to
      // jobs they personally posted (e.g. for testing).
      filter = { postedBy: req.user._id };
    } else {
      const company = await Company.findOne({
        $or: [{ owner: req.user._id }, { "members.user": req.user._id }],
      }).select("_id");
      if (!company) {
        return res.json({ success: true, data: [], pagination: { total: 0, page: pageNum, limit: limitNum, totalPages: 0 } });
      }
      filter = { company: company._id };
    }
    if (status) filter.status = status;

    const [jobs, total] = await Promise.all([
      Job.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum)
        .populate("company", "name logo").populate("postedBy", "name avatar").lean(),
      Job.countDocuments(filter),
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

// ─── Save / Unsave Job ───────────────────────────
exports.toggleSaveJob = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const user = req.user;
    const isSaved = user.savedJobs?.includes(jobId);

    const update = isSaved
      ? { $pull: { savedJobs: jobId } }
      : { $addToSet: { savedJobs: jobId } };

    await user.constructor.findByIdAndUpdate(user._id, update);
    res.json({ success: true, saved: !isSaved });
  } catch (error) {
    next(error);
  }
};

// ─── Get Featured Jobs ───────────────────────────
exports.getFeaturedJobs = async (req, res, next) => {
  try {
    const cacheKey = "jobs:featured";
    const cached = await cache.get(cacheKey);
    if (cached) return res.json({ success: true, data: cached });

    const jobs = await Job.find({ status: "active", isFeatured: true })
      .sort({ createdAt: -1 })
      .limit(8)
      .populate("company", "name logo slug isVerified")
      .lean();

    await cache.set(cacheKey, jobs, 600);
    res.json({ success: true, data: jobs });
  } catch (error) {
    next(error);
  }
};