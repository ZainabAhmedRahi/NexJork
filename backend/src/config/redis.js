const Redis = require("ioredis");
const logger = require("./logger");

let redis = null;

const connectRedis = () => {
  try {
    redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379", {
    lazyConnect: true,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    keepAlive: 10000,
    retryStrategy: (times) => {
      // Keep retrying indefinitely with capped exponential backoff instead
      // of giving up after a few attempts — cloud Redis providers often
      // close idle connections, and we want the app to self-heal rather
      // than run with caching silently dead until a manual restart.
      return Math.min(times * 500, 10000);
    },
    });

    redis.on("connect", () => logger.info("✅ Redis connected"));
    redis.on("error", (err) => logger.warn("Redis error (non-fatal):", err.message));

    return redis;
  } catch (error) {
    logger.warn("Redis unavailable, caching disabled");
    return null;
  }
};

const getRedis = () => redis;

// Cache helpers
const cache = {
  async get(key) {
    if (!redis) return null;
    try {
      const data = await redis.get(key);
      return data ? JSON.parse(data) : null;
    } catch { return null; }
  },

  async set(key, value, ttlSeconds = 300) {
    if (!redis) return;
    try {
      await redis.setex(key, ttlSeconds, JSON.stringify(value));
    } catch { /* silent fail */ }
  },

  async del(key) {
    if (!redis) return;
    try {
      await redis.del(key);
    } catch { /* silent fail */ }
  },

  async delPattern(pattern) {
    if (!redis) return;
    try {
      const keys = await redis.keys(pattern);
      if (keys.length) await redis.del(...keys);
    } catch { /* silent fail */ }
  },
};

module.exports = { connectRedis, getRedis, cache };