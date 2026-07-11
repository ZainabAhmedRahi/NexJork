const router = require("express").Router();
const applicationController = require("../controllers/application.controller");
const { protect, authorize } = require("../middleware/auth.middleware");
const { uploadResume } = require("../config/cloudinary");
const validate = require("../middleware/validate.middleware");
const { applyJobSchema } = require("../validators/schemas");

router.use(protect);

// Job seeker
router.get("/my", authorize("jobseeker"), applicationController.getMyApplications);
router.post("/job/:jobId", authorize("jobseeker"), uploadResume.single("resume"), validate(applyJobSchema), applicationController.applyToJob);
router.patch("/:id/withdraw", authorize("jobseeker"), applicationController.withdrawApplication);

// Employer
router.get("/job/:jobId", authorize("employer", "admin"), applicationController.getJobApplicants);
router.patch("/:id/status", authorize("employer", "admin"), applicationController.updateApplicationStatus);

module.exports = router;
