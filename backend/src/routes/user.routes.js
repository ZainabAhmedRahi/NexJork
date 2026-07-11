const router = require("express").Router();
const userController = require("../controllers/user.controller");
const { protect, authorize } = require("../middleware/auth.middleware");
const { uploadAvatar, uploadResume } = require("../config/cloudinary");
const validate = require("../middleware/validate.middleware");
const { updateProfileSchema } = require("../validators/schemas");

router.use(protect);
router.get("/saved-jobs", authorize("jobseeker"), userController.getSavedJobs);
router.patch("/profile", validate(updateProfileSchema), userController.updateProfile);
router.post("/avatar", uploadAvatar.single("avatar"), userController.uploadAvatar);
router.post("/resume", authorize("jobseeker"), uploadResume.single("resume"), userController.uploadResume);
router.patch("/experience", authorize("jobseeker"), userController.updateExperience);
router.patch("/education", authorize("jobseeker"), userController.updateEducation);
router.get("/:id", userController.getUserProfile);

module.exports = router;
