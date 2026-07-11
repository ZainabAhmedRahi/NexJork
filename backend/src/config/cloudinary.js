const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const multer = require("multer");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ─── Avatar Storage ──────────────────────────────
const avatarStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "nexjork/avatars",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
    transformation: [{ width: 400, height: 400, crop: "fill", gravity: "face" }],
  },
});

// ─── Logo Storage ─────────────────────────────────
const logoStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "nexjork/logos",
    allowed_formats: ["jpg", "jpeg", "png", "webp", "svg"],
    transformation: [{ width: 300, height: 300, crop: "limit" }],
  },
});

// ─── Resume Storage ──────────────────────────────
const resumeStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "nexjork/resumes",
    allowed_formats: ["pdf"],
    resource_type: "raw",
  },
});

const fileFilter = (allowedTypes) => (req, file, cb) => {
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type. Allowed: ${allowedTypes.join(", ")}`), false);
  }
};

const uploadAvatar = multer({
  storage: avatarStorage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: fileFilter(["image/jpeg", "image/png", "image/webp"]),
});

const uploadLogo = multer({
  storage: logoStorage,
  limits: { fileSize: 3 * 1024 * 1024 }, // 3MB
  fileFilter: fileFilter(["image/jpeg", "image/png", "image/webp", "image/svg+xml"]),
});

const uploadResume = multer({
  storage: resumeStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: fileFilter(["application/pdf"]),
});

module.exports = { cloudinary, uploadAvatar, uploadLogo, uploadResume };
