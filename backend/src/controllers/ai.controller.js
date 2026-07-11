const User = require("../models/user.model");
const Job = require("../models/job.model");
const { cache } = require("../config/redis");
const { logActivity } = require("../services/activityLog.service");
const logger = require("../config/logger");
const {
  AIServiceError,
  extractResumeText,
  getJobMatchInsights,
  getResumeFeedback,
} = require("../services/ai.service");

// Free-tier LLM APIs are rate-limited, and re-scoring the same resume
// against the same job (or re-reviewing an unchanged resume) wastes both
// quota and the user's time waiting. Cache results for a while and bust
// the cache whenever the resume is re-uploaded (see user.controller.js).
const MATCH_CACHE_TTL = 60 * 60 * 24; // 24h
const FEEDBACK_CACHE_TTL = 60 * 60 * 24; // 24h

async function fetchResumeBuffer(resumeUrl) {
  const response = await fetch(resumeUrl);
  if (!response.ok) {
    throw new AIServiceError("Couldn't download the resume file.", 400);
  }
  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

// ─── POST /api/ai/job-match/:jobId ───────────────────────────
// Job seeker: score their on-file resume against a specific job.
exports.getJobMatch = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user.resumeUrl) {
      return res.status(400).json({
        success: false,
        message: "Upload a resume to your profile before requesting a match score.",
      });
    }

    const job = await Job.findById(req.params.jobId).populate("company", "name");
    if (!job) return res.status(404).json({ success: false, message: "Job not found" });

    const cacheKey = `ai:match:${user._id}:${job._id}:${user.resumePublicId || "na"}`;
    const cached = await cache.get(cacheKey);
    if (cached) return res.json({ success: true, cached: true, data: cached });

    const buffer = await fetchResumeBuffer(user.resumeUrl);
    const resumeText = await extractResumeText(buffer);
    const insights = await getJobMatchInsights({ resumeText, job });

    await cache.set(cacheKey, insights, MATCH_CACHE_TTL);
    await logActivity({
      actor: user,
      action: "ai_job_match_requested",
      targetType: "Job",
      targetId: job._id,
      targetLabel: job.title,
      message: `${user.name} requested an AI match score for "${job.title}"`,
      meta: { matchScore: insights.matchScore },
      req,
    });

    res.json({ success: true, cached: false, data: insights });
  } catch (error) {
    if (error instanceof AIServiceError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    logger.error("getJobMatch failed", { message: error.message });
    next(error);
  }
};

// ─── POST /api/ai/resume-feedback ────────────────────────────
// Job seeker: general resume review, independent of any job posting.
exports.getResumeFeedbackHandler = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user.resumeUrl) {
      return res.status(400).json({
        success: false,
        message: "Upload a resume to your profile before requesting feedback.",
      });
    }

    const cacheKey = `ai:feedback:${user._id}:${user.resumePublicId || "na"}`;
    const cached = await cache.get(cacheKey);
    if (cached) return res.json({ success: true, cached: true, data: cached });

    const buffer = await fetchResumeBuffer(user.resumeUrl);
    const resumeText = await extractResumeText(buffer);
    const feedback = await getResumeFeedback({ resumeText });

    await cache.set(cacheKey, feedback, FEEDBACK_CACHE_TTL);
    await logActivity({
      actor: user,
      action: "ai_resume_feedback_requested",
      targetType: "User",
      targetId: user._id,
      targetLabel: user.name,
      message: `${user.name} requested AI resume feedback`,
      meta: { overallScore: feedback.overallScore },
      req,
    });

    res.json({ success: true, cached: false, data: feedback });
  } catch (error) {
    if (error instanceof AIServiceError) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    logger.error("getResumeFeedback failed", { message: error.message });
    next(error);
  }
};
