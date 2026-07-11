const Notification = require("../models/notification.model");
const User = require("../models/user.model");
const { emitToUser } = require("../config/socket");
const logger = require("../config/logger");

exports.createNotification = async (userId, { type, title, message, data, link }) => {
  try {
    const notification = await Notification.create({ recipient: userId, type, title, message, data, link });
    emitToUser(userId.toString(), "notification:new", notification);
    return notification;
  } catch (error) {
    logger.error("Create notification error:", error);
  }
};

// Fan out a notification to every admin user (e.g. new pending job/company, new signup).
exports.notifyAdmins = async ({ type, title, message, data, link }) => {
  try {
    const admins = await User.find({ role: "admin" }).select("_id");
    await Promise.all(
      admins.map((admin) =>
        exports.createNotification(admin._id, { type, title, message, data, link })
      )
    );
  } catch (error) {
    logger.error("Notify admins error:", error);
  }
};

exports.getNotifications = async (userId, { page = 1, limit = 20, unreadOnly = false }) => {
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;
  const filter = { recipient: userId };
  if (unreadOnly) filter.isRead = false;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: userId, isRead: false }),
  ]);

  return { notifications, total, unreadCount, page: pageNum, totalPages: Math.ceil(total / limitNum) };
};

exports.markAllRead = async (userId) => {
  await Notification.updateMany({ recipient: userId, isRead: false }, { isRead: true, readAt: new Date() });
};

exports.markOneRead = async (notificationId, userId) => {
  return Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId },
    { isRead: true, readAt: new Date() },
    { new: true }
  );
};