const { Queue } = require("bullmq");
const { getRedis } = require("../config/redis");
const logger = require("../config/logger");

let emailQueue = null;
let jobExpiryQueue = null;

const getQueues = () => {
  const redis = getRedis();
  if (!redis) return { emailQueue: null, jobExpiryQueue: null };

  if (!emailQueue) {
    emailQueue = new Queue("email", { connection: redis });
    jobExpiryQueue = new Queue("job-expiry", { connection: redis });
  }
  return { emailQueue, jobExpiryQueue };
};

exports.addEmailJob = async (type, data) => {
  const { emailQueue } = getQueues();
  if (!emailQueue) return;
  try {
    await emailQueue.add(type, data, { attempts: 3, backoff: { type: "exponential", delay: 2000 } });
  } catch (err) {
    logger.warn("Email queue unavailable:", err.message);
  }
};

exports.addJobExpiryJob = async (jobId, expiresAt) => {
  const { jobExpiryQueue } = getQueues();
  if (!jobExpiryQueue) return;
  try {
    const delay = new Date(expiresAt).getTime() - Date.now();
    if (delay > 0) {
      await jobExpiryQueue.add("expire-job", { jobId }, { delay, attempts: 2 });
    }
  } catch (err) {
    logger.warn("Job expiry queue unavailable:", err.message);
  }
};
