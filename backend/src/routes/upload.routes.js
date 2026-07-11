const router = require("express").Router();
const { protect } = require("../middleware/auth.middleware");

router.use(protect);
router.get("/health", (req, res) => res.json({ success: true, message: "Upload service ready" }));

module.exports = router;
