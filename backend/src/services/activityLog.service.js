const ActivityLog = require("../models/activityLog.model");
const logger = require("../config/logger");

/**
 * Record a significant platform action. Never throws — logging failures
 * should never break the request that triggered them.
 */
exports.logActivity = async ({ actor, action, targetType, targetId, targetLabel, message, meta, req }) => {
  try {
    await ActivityLog.create({
      actor: actor?._id || actor || null,
      actorName: actor?.name || (actor === null ? "System" : undefined),
      actorRole: actor?.role || (actor === null ? "system" : undefined),
      action,
      targetType,
      targetId,
      targetLabel,
      message,
      meta,
      ipAddress: req?.ip,
    });
  } catch (error) {
    logger.error("Activity log error:", error);
  }
};

exports.getActivityLogs = async ({ page = 1, limit = 20, action, actorRole }) => {
  const pageNum = parseInt(page);
  const limitNum = parseInt(limit);
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (action) filter.action = action;
  if (actorRole) filter.actorRole = actorRole;

  const [logs, total] = await Promise.all([
    ActivityLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    ActivityLog.countDocuments(filter),
  ]);

  return { logs, total, page: pageNum, totalPages: Math.ceil(total / limitNum) };
};