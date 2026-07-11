const User = require("../models/user.model");
const { sendContactFormEmail } = require("../services/email.service");
const logger = require("../config/logger");

// Public endpoint — returns only the admin's email/phone so pages like
// /pricing can show a real contact without exposing any other admin data.
exports.getAdminContact = async (req, res, next) => {
  try {
    const admin = await User.findOne({ role: "admin" }).select("email phone name").lean();
    if (!admin) {
      return res.status(404).json({ success: false, message: "No admin contact configured" });
    }
    res.json({
      success: true,
      data: { email: admin.email, phone: admin.phone || null },
    });
  } catch (error) {
    next(error);
  }
};

// Public endpoint — sends the visitor's message to the admin's inbox via
// the existing email service. Admin can hit "reply" to respond directly.
exports.submitContactForm = async (req, res, next) => {
  try {
    const { name, email, message } = req.body;
    const admin = await User.findOne({ role: "admin" }).select("email").lean();
    if (!admin) {
      return res.status(503).json({ success: false, message: "Contact isn't available right now. Please try again later." });
    }

    await sendContactFormEmail({ to: admin.email, name, email, message });
    res.json({ success: true, message: "Message sent — we'll get back to you soon." });
  } catch (error) {
    logger.error("Contact form send error:", error);
    res.status(502).json({ success: false, message: "Couldn't send your message right now. Please try again in a moment." });
  }
};