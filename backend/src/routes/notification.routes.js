const router = require("express").Router();
const { protect } = require("../middleware/auth.middleware");
const notificationService = require("../services/notification.service");

router.use(protect);

router.get("/", async (req, res, next) => {
  try {
    const { page, limit, unreadOnly } = req.query;
    const result = await notificationService.getNotifications(req.user._id, { page, limit, unreadOnly: unreadOnly === "true" });
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
});

router.patch("/read-all", async (req, res, next) => {
  try {
    await notificationService.markAllRead(req.user._id);
    res.json({ success: true, message: "All notifications marked as read" });
  } catch (err) { next(err); }
});

router.patch("/:id/read", async (req, res, next) => {
  try {
    const notification = await notificationService.markOneRead(req.params.id, req.user._id);
    res.json({ success: true, data: notification });
  } catch (err) { next(err); }
});

module.exports = router;
