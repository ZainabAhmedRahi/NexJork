const router = require("express").Router();
const adminController = require("../controllers/admin.controller");
const { protect, authorize } = require("../middleware/auth.middleware");

router.use(protect, authorize("admin"));

router.get("/stats", adminController.getDashboardStats);
router.get("/users", adminController.getUsers);
router.patch("/users/:id/toggle-status", adminController.toggleUserStatus);
router.get("/jobs/pending", adminController.getPendingJobs);
router.patch("/jobs/:id/approve", adminController.approveJob);
router.patch("/jobs/:id/reject", adminController.rejectJob);
router.patch("/jobs/:id/featured", adminController.toggleFeatured);
router.get("/companies/pending", adminController.getPendingCompanies);
router.patch("/companies/:id/approve", adminController.approveCompany);
router.patch("/companies/:id/subscription", adminController.updateSubscription);
router.get("/activity-logs", adminController.getActivityLogs);

module.exports = router;