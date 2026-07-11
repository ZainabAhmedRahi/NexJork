const router = require("express").Router();
const jobController = require("../controllers/job.controller");
const { protect, authorize, optionalAuth } = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const { createJobSchema } = require("../validators/schemas");

// Public routes
router.get("/", optionalAuth, jobController.getJobs);
router.get("/featured", jobController.getFeaturedJobs);
router.get("/:slug", optionalAuth, jobController.getJob);

// Authenticated routes
router.use(protect);
router.post("/", authorize("employer", "admin"), validate(createJobSchema), jobController.createJob);
router.get("/employer/my-jobs", authorize("employer", "admin"), jobController.getEmployerJobs);
router.patch("/:jobId/save", authorize("jobseeker"), jobController.toggleSaveJob);
router.put("/:id", authorize("employer", "admin"), jobController.updateJob);
router.delete("/:id", authorize("employer", "admin"), jobController.deleteJob);

module.exports = router;
