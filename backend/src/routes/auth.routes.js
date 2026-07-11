const router = require("express").Router();
const passport = require("passport");
const authController = require("../controllers/auth.controller");
const { protect } = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } = require("../validators/schemas");

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication endpoints
 */

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string }
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 8 }
 *               role: { type: string, enum: [jobseeker, employer] }
 *     responses:
 *       201: { description: User registered successfully }
 *       400: { description: Validation error or email exists }
 */
router.post("/register", validate(registerSchema), authController.register);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login with email and password
 *     tags: [Auth]
 */
router.post("/login", validate(loginSchema), authController.login);

router.get("/me", protect, authController.getMe);
router.post("/forgot-password", validate(forgotPasswordSchema), authController.forgotPassword);
router.patch("/reset-password/:token", validate(resetPasswordSchema), authController.resetPassword);
router.patch("/verify-email/:token", authController.verifyEmail);
router.patch("/change-password", protect, authController.changePassword);

// Google OAuth
router.get("/google", passport.authenticate("google", { scope: ["profile", "email"], session: false }));
router.get("/google/callback",
  passport.authenticate("google", { session: false, failureRedirect: "/auth/error" }),
  authController.googleCallback
);

module.exports = router;
