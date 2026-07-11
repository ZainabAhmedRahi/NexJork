const { Worker } = require("bullmq");
const Job = require("../models/job.model");
const { getRedis } = require("../config/redis");
const { sendWelcomeEmail, sendPasswordResetEmail, sendApplicationConfirmationEmail } = require("../services/email.service");
const logger = require("../config/logger");

exports.initWorkers = () => {
  const redis = getRedis();
  if (!redis) {
    logger.warn("Redis not available — BullMQ workers disabled");
    return;
  }

  // ─── Email Worker ──────────────────────────────
  const emailWorker = new Worker(
    "email",
    async (bullJob) => {
      const { type, data } = bullJob;
      logger.info(`Processing email job: ${type}`);
      switch (type) {
        case "welcome": await sendWelcomeEmail(data.user); break;
        case "password-reset": await sendPasswordResetEmail(data.user, data.resetUrl); break;
        case "application-confirm": await sendApplicationConfirmationEmail(data.applicant, data.job); break;
        default: logger.warn(`Unknown email type: ${type}`);
      }
    },
    { connection: redis, concurrency: 5 }
  );

  emailWorker.on("completed", (job) => logger.info(`Email job ${job.id} completed`));
  emailWorker.on("failed", (job, err) => logger.error(`Email job ${job?.id} failed:`, err.message));

  // ─── Job Expiry Worker ─────────────────────────
  const jobExpiryWorker = new Worker(
    "job-expiry",
    async (bullJob) => {
      const { jobId } = bullJob.data;
      await Job.findByIdAndUpdate(jobId, { status: "expired" });
      logger.info(`Job ${jobId} marked as expired`);
    },
    { connection: redis }
  );

  jobExpiryWorker.on("failed", (job, err) => logger.error(`Job expiry failed for ${job?.data?.jobId}:`, err.message));

  logger.info("✅ BullMQ workers initialized");
};
