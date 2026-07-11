const { z } = require("zod");

// ─── Auth ─────────────────────────────────────────
exports.registerSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Name must be at least 2 characters").max(100),
    email: z.string().email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Must contain uppercase letter")
      .regex(/[0-9]/, "Must contain a number"),
    role: z.enum(["jobseeker", "employer"]).optional(),
  }),
});

exports.loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1, "Password is required"),
  }),
});

exports.forgotPasswordSchema = z.object({
  body: z.object({ email: z.string().email() }),
});

// ─── Public ───────────────────────────────────────
exports.contactSchema = z.object({
  body: z.object({
    name: z.string().min(2, "Name must be at least 2 characters").max(100),
    email: z.string().email("Invalid email address"),
    message: z.string().min(10, "Message must be at least 10 characters").max(2000),
  }),
});

exports.resetPasswordSchema = z.object({
  body: z.object({
    password: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
  }),
  params: z.object({ token: z.string() }),
});

// ─── Jobs ─────────────────────────────────────────
exports.createJobSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(200),
    description: z.string().min(50).max(20000),
    companyId: z.string().min(1, "Company ID required"),
    type: z.enum(["full-time", "part-time", "contract", "freelance", "internship"]),
    workMode: z.enum(["onsite", "remote", "hybrid"]),
    experienceLevel: z.enum(["entry", "mid", "senior", "lead", "executive"]),
    category: z.string().min(1),
    location: z.object({
      city: z.string().optional(),
      country: z.string().optional(),
    }).optional(),
    salary: z.object({
      min: z.number().optional(),
      max: z.number().optional(),
      currency: z.string().default("USD"),
      period: z.enum(["hourly", "monthly", "yearly"]).default("yearly"),
      disclosed: z.boolean().default(true),
    }).optional(),
    skills: z.array(z.string()).max(20).optional(),
    requirements: z.string().max(10000).optional(),
    responsibilities: z.string().max(10000).optional(),
    benefits: z.string().max(5000).optional(),
  }),
});

// ─── Applications ─────────────────────────────────
exports.applyJobSchema = z.object({
  body: z.object({
    coverLetter: z.string().min(50, "Cover letter must be at least 50 characters").max(5000).optional(),
  }),
  params: z.object({ jobId: z.string() }),
});

// ─── Company ──────────────────────────────────────
exports.createCompanySchema = z.object({
  body: z.object({
    name: z.string().min(2).max(200),
    industry: z.string().min(1),
    description: z.string().max(5000).optional(),
    website: z.string().url().optional().or(z.literal("")),
    size: z.enum(["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"]).optional(),
    location: z.object({
      city: z.string().optional(),
      country: z.string().optional(),
    }).optional(),
  }),
});

// ─── Profile ──────────────────────────────────────
exports.updateProfileSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(100).optional(),
    headline: z.string().max(220).optional(),
    bio: z.string().max(2000).optional(),
    location: z.string().optional(),
    phone: z.string().optional(),
    website: z.string().url().optional().or(z.literal("")),
    skills: z.array(z.string()).max(30).optional(),
    linkedin: z.string().optional(),
    github: z.string().optional(),
  }),
});

// ─── Team ─────────────────────────────────────────
exports.inviteMemberSchema = z.object({
  body: z.object({
    email: z.string().email("Invalid email address"),
    role: z.enum(["admin", "recruiter"]).default("recruiter"),
  }),
});

exports.updateMemberRoleSchema = z.object({
  body: z.object({
    role: z.enum(["admin", "recruiter"]),
  }),
});