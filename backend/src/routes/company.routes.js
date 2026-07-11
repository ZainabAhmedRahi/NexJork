const router = require("express").Router();
const companyController = require("../controllers/company.controller");
const { protect, authorize } = require("../middleware/auth.middleware");
const { uploadLogo } = require("../config/cloudinary");
const validate = require("../middleware/validate.middleware");
const { createCompanySchema, inviteMemberSchema, updateMemberRoleSchema } = require("../validators/schemas");

router.get("/", companyController.getCompanies);
router.get("/mine", protect, authorize("employer"), companyController.getMyCompany);

// Team invites — token-based, so these sit above the /:slug catch-all
// but don't collide with it (they're always 2+ path segments).
router.get("/invites/:token", companyController.getInvitePreview);
router.post("/invites/:token/accept", protect, companyController.acceptInvite);

router.get("/:slug", companyController.getCompany);
router.post("/", protect, authorize("employer"), validate(createCompanySchema), companyController.createCompany);
router.put("/:id", protect, authorize("employer", "admin"), companyController.updateCompany);
router.patch("/:id/plan", protect, authorize("employer", "admin"), companyController.updatePlan);
router.post("/:id/checkout-session", protect, authorize("employer", "admin"), companyController.createCheckoutSession);
router.get("/:id/checkout-session/confirm", protect, authorize("employer", "admin"), companyController.confirmCheckout);
router.post("/logo", protect, authorize("employer"), uploadLogo.single("logo"), companyController.uploadLogo);

// Team / workspace management
router.get("/:id/team", protect, authorize("employer", "admin"), companyController.getTeam);
router.post("/:id/invites", protect, authorize("employer", "admin"), validate(inviteMemberSchema), companyController.inviteMember);
router.post("/:id/invites/:inviteId/resend", protect, authorize("employer", "admin"), companyController.resendInvite);
router.delete("/:id/invites/:inviteId", protect, authorize("employer", "admin"), companyController.cancelInvite);
router.patch("/:id/members/:userId", protect, authorize("employer", "admin"), validate(updateMemberRoleSchema), companyController.updateMemberRole);
router.delete("/:id/members/:userId", protect, authorize("employer", "admin"), companyController.removeMember);

module.exports = router;