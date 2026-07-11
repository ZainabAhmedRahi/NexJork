const router = require("express").Router();
const publicController = require("../controllers/public.controller");
const validate = require("../middleware/validate.middleware");
const { contactSchema } = require("../validators/schemas");

router.get("/admin-contact", publicController.getAdminContact);
router.post("/contact", validate(contactSchema), publicController.submitContactForm);

module.exports = router;