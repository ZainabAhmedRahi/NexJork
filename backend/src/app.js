require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const mongoSanitize = require("express-mongo-sanitize");
const rateLimit = require("express-rate-limit");
const passport = require("passport");

const connectDB = require("./config/database");
const { connectRedis } = require("./config/redis");   
const logger = require("./config/logger");
const { setupSwagger } = require("./docs/swagger");
const { initSocket } = require("./config/socket");
const { initWorkers } = require("./jobs/workers");

// Route imports
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const jobRoutes = require("./routes/job.routes");
const companyRoutes = require("./routes/company.routes");
const applicationRoutes = require("./routes/application.routes");
const adminRoutes = require("./routes/admin.routes");
const uploadRoutes = require("./routes/upload.routes");
const notificationRoutes = require("./routes/notification.routes");
const publicRoutes = require("./routes/public.routes");
const aiRoutes = require("./routes/ai.routes");

// Middleware imports
const { errorHandler, notFound } = require("./middleware/error.middleware");
const { morganMiddleware } = require("./middleware/morgan.middleware");

// Passport config
require("./config/passport");

const app = express();
const server = http.createServer(app);

// ─── Security ────────────────────────────────────
app.use(helmet());
app.use(mongoSanitize());

// ─── CORS ────────────────────────────────────────
app.use(
  cors({
    origin: [process.env.CLIENT_URL || "http://localhost:3000"],
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ─── Rate Limiting ───────────────────────────────
const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, please try again later." },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { success: false, message: "Too many auth attempts, please try again later." },
});

app.use("/api", globalLimiter);
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);

// ─── Body Parsing ────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());
app.use(compression());

// ─── Logging ─────────────────────────────────────
app.use(morganMiddleware);

// ─── Passport ────────────────────────────────────
app.use(passport.initialize());

// ─── Swagger ─────────────────────────────────────
setupSwagger(app);

// ─── Health Check ────────────────────────────────
app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "NexJork API is running",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// ─── Routes ──────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/companies", companyRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/ai", aiRoutes);

// ─── Error Handling ──────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ─── Socket.io ───────────────────────────────────
initSocket(server);

// ─── Start Server ────────────────────────────────
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    connectRedis();
    initWorkers();
    server.listen(PORT, () => {
      logger.info(`🚀 NexJork API running on port ${PORT} [${process.env.NODE_ENV}]`);
      logger.info(`📚 Swagger docs: http://localhost:${PORT}/api-docs`);
    });
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();

// ─── Graceful Shutdown ───────────────────────────
process.on("unhandledRejection", (err) => {
  logger.error("Unhandled Promise Rejection:", err);
  server.close(() => process.exit(1));
});

process.on("uncaughtException", (err) => {
  logger.error("Uncaught Exception:", err);
  process.exit(1);
});

module.exports = app;