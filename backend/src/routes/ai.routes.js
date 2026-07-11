const router = require("express").Router();
const aiController = require("../controllers/ai.controller");
const { protect, authorize } = require("../middleware/auth.middleware");
const rateLimit = require("express-rate-limit");

// Free-tier LLM APIs have modest rate limits — protect the shared quota
// with a stricter per-user limiter on top of the global API limiter.
const aiLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 10,
  keyGenerator: (req) => req.user?._id?.toString() || req.ip,
  message: { success: false, message: "Too many AI requests — please try again shortly." },
});

router.use(protect, authorize("jobseeker"), aiLimiter);

router.post("/job-match/:jobId", aiController.getJobMatch);
router.post("/resume-feedback", aiController.getResumeFeedbackHandler);

module.exports = router;