const crypto = require("crypto");
const Company = require("../models/company.model");
const Job = require("../models/job.model");
const User = require("../models/user.model");
const { cloudinary } = require("../config/cloudinary");
const { cache } = require("../config/redis");
const { notifyAdmins, createNotification } = require("../services/notification.service");
const { logActivity } = require("../services/activityLog.service");
const { requireStripe, PRICE_IDS } = require("../config/stripe");
const { sendTeamInviteEmail } = require("../services/email.service");
const logger = require("../config/logger");

// ─── Get All Companies ───────────────────────────
exports.getCompanies = async (req, res, next) => {
  try {
    const { q, industry, size, page = 1, limit = 20 } = req.query;
    const pageNum = parseInt(page);
    const limitNum = Math.min(50, parseInt(limit));
    const skip = (pageNum - 1) * limitNum;

    const filter = { status: "approved", isActive: true };
    if (q) filter.$text = { $search: q };
    if (industry) filter.industry = industry;
    if (size) filter.size = size;

    const [companies, total] = await Promise.all([
      Company.find(filter)
        .sort({ totalJobs: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .select("name slug logo location industry size totalJobs isVerified")
        .lean(),
      Company.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: companies,
      pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Get Company ─────────────────────────────────
exports.getCompany = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const cacheKey = `company:${slug}`;
    const cached = await cache.get(cacheKey);
    if (cached) return res.json({ success: true, data: cached });

    const company = await Company.findOne({ slug, isActive: true })
      .populate("owner", "name avatar")
      .lean();

    if (!company) return res.status(404).json({ success: false, message: "Company not found" });

    const activeJobs = await Job.find({ company: company._id, status: "active" })
      .select("title type workMode location salary createdAt slug")
      .limit(10).lean();

    const result = { ...company, activeJobs };
    await cache.set(cacheKey, result, 300);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

// ─── Create Company ──────────────────────────────
exports.createCompany = async (req, res, next) => {
  try {
    const existingCompany = await Company.findOne({
      $or: [{ owner: req.user._id }, { "members.user": req.user._id }],
    });
    if (existingCompany) {
      return res.status(400).json({ success: false, message: "You're already part of a company workspace" });
    }

    const company = await Company.create({ ...req.body, owner: req.user._id });

    await notifyAdmins({
      type: "company_pending_review",
      title: "New company pending review",
      message: `"${company.name}" was just registered and is awaiting approval.`,
      link: "/admin?tab=companies",
      data: { companyId: company._id },
    });

    await logActivity({
      actor: req.user,
      action: "company_created",
      targetType: "Company",
      targetId: company._id,
      targetLabel: company.name,
      message: `${req.user.name} registered company "${company.name}"`,
      req,
    });

    res.status(201).json({ success: true, data: company, message: "Company created. Pending admin approval." });
  } catch (error) {
    next(error);
  }
};

// ─── Update Company ──────────────────────────────
exports.updateCompany = async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) return res.status(404).json({ success: false, message: "Company not found" });

    const isOwner = company.owner.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    const allowedUpdates = ["description", "industry", "size", "website", "email", "phone", "location", "socialLinks"];
    const updates = {};
    allowedUpdates.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });

    const updated = await Company.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    await cache.del(`company:${updated.slug}`);
    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

// ─── Plan limits (job posts allowed per plan) ──────
const PLAN_LIMITS = { free: 5, pro: 25, enterprise: 999 };

// ─── Downgrade to Free (cancels any active Stripe subscription) ──
exports.updatePlan = async (req, res, next) => {
  try {
    const { plan } = req.body;
    if (plan !== "free") {
      return res.status(400).json({
        success: false,
        message: "Use the checkout flow to upgrade to a paid plan.",
      });
    }

    const company = await Company.findById(req.params.id);
    if (!company) return res.status(404).json({ success: false, message: "Company not found" });

    const isOwner = company.owner.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    if (company.stripeSubscriptionId) {
      try {
        const stripe = requireStripe();
        await stripe.subscriptions.cancel(company.stripeSubscriptionId);
      } catch (error) {
        // If Stripe isn't configured or the subscription is already gone,
        // don't block the downgrade — just log it and proceed.
        logger.warn("Stripe subscription cancel failed (continuing with downgrade)", {
          message: error.message,
        });
      }
    }

    company.plan = "free";
    company.jobPostsLimit = PLAN_LIMITS.free;
    company.stripeSubscriptionId = undefined;
    company.stripeSubscriptionStatus = undefined;
    await company.save();
    await cache.del(`company:${company.slug}`);

    await logActivity({
      actor: req.user,
      action: "company_subscription_updated",
      targetType: "Company",
      targetId: company._id,
      targetLabel: company.name,
      message: `${req.user.name} downgraded "${company.name}" to the Free plan`,
      req,
    });

    res.json({ success: true, data: company });
  } catch (error) {
    next(error);
  }
};

// ─── Create a Stripe Checkout Session for Pro/Enterprise ──
// Real Stripe integration, test mode. Card details are entered on Stripe's
// hosted page and never touch our server. Confirmed via confirmCheckout
// below when the user is redirected back — no webhook needed for this
// simple flow (renewals/cancellations from the Stripe side won't sync
// automatically; see README for the webhook-based upgrade path).
exports.createCheckoutSession = async (req, res, next) => {
  try {
    const stripe = requireStripe();
    const { plan } = req.body;

    if (!["pro", "enterprise"].includes(plan)) {
      return res.status(400).json({ success: false, message: "Invalid plan" });
    }
    const priceId = PRICE_IDS[plan];
    if (!priceId) {
      return res.status(503).json({
        success: false,
        message: `No Stripe price configured for the ${plan} plan.`,
      });
    }

    const company = await Company.findById(req.params.id);
    if (!company) return res.status(404).json({ success: false, message: "Company not found" });

    const isOwner = company.owner.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    // Reuse the Stripe customer if we've already created one for this company.
    let customerId = company.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        name: company.name,
        email: company.email || req.user.email,
        metadata: { companyId: company._id.toString() },
      });
      customerId = customer.id;
      company.stripeCustomerId = customerId;
      await company.save();
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${process.env.CLIENT_URL}/pricing?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.CLIENT_URL}/pricing?checkout=cancelled`,
      metadata: { companyId: company._id.toString(), plan },
    });

    res.json({ success: true, data: { url: session.url } });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    logger.error("createCheckoutSession failed", { message: error.message });
    next(error);
  }
};

// ─── Confirm a Checkout Session after redirect back from Stripe ──
exports.confirmCheckout = async (req, res, next) => {
  try {
    const stripe = requireStripe();
    const { sessionId } = req.query;
    if (!sessionId) {
      return res.status(400).json({ success: false, message: "Missing session_id" });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["subscription"],
    });

    const company = await Company.findById(req.params.id);
    if (!company) return res.status(404).json({ success: false, message: "Company not found" });

    const isOwner = company.owner.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    // Guard against a stale/foreign session id being confirmed against this company.
    if (session.metadata?.companyId !== company._id.toString()) {
      return res.status(400).json({ success: false, message: "Session does not match this company" });
    }

    if (session.payment_status !== "paid" && session.status !== "complete") {
      return res.status(400).json({ success: false, message: "Payment not completed yet" });
    }

    const plan = session.metadata?.plan;
    if (!["pro", "enterprise"].includes(plan)) {
      return res.status(400).json({ success: false, message: "Unrecognized plan on session" });
    }

    company.plan = plan;
    company.jobPostsLimit = PLAN_LIMITS[plan];
    company.stripeSubscriptionId = session.subscription?.id || session.subscription;
    company.stripeSubscriptionStatus = session.subscription?.status || "active";
    await company.save();
    await cache.del(`company:${company.slug}`);

    await logActivity({
      actor: req.user,
      action: "company_subscription_updated",
      targetType: "Company",
      targetId: company._id,
      targetLabel: company.name,
      message: `${req.user.name} upgraded "${company.name}" to the ${plan} plan`,
      req,
    });

    res.json({ success: true, data: company });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    logger.error("confirmCheckout failed", { message: error.message });
    next(error);
  }
};

// ─── Upload Company Logo ──────────────────────────
exports.uploadLogo = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "No file uploaded" });

    const company = await Company.findOne({
      $or: [{ owner: req.user._id }, { "members.user": req.user._id, "members.role": "admin" }],
    });
    if (!company) return res.status(404).json({ success: false, message: "Company not found" });

    if (company.logoPublicId) {
      await cloudinary.uploader.destroy(company.logoPublicId).catch(() => {});
    }

    company.logo = req.file.path;
    company.logoPublicId = req.file.filename;
    await company.save();
    await cache.del(`company:${company.slug}`);

    res.json({ success: true, logo: company.logo });
  } catch (error) {
    next(error);
  }
};

// ─── Get My Company ──────────────────────────────
// A company is a shared workspace, so this must resolve for the owner
// AND for any invited teammate (admin/recruiter member) — not just the
// owner. Everything downstream (dashboard, team page, post-job, etc.)
// depends on this endpoint to figure out "which company am I in".
//
// A user can only ever own one company (createCompany blocks a second),
// but they could in principle be a *member* of a different company too
// (e.g. from earlier test invites). $or with no sort order is not
// deterministic about which one comes back, so we resolve ownership
// first and only fall back to membership if they don't own one.
exports.getMyCompany = async (req, res, next) => {
  try {
    let company = await Company.findOne({ owner: req.user._id });
    if (!company) {
      company = await Company.findOne({ "members.user": req.user._id });
    }
    if (!company) return res.status(404).json({ success: false, message: "No company found. Create one first." });
    res.json({ success: true, data: company });
  } catch (error) {
    next(error);
  }
};

// ════════════════════════════════════════════════════════════
// Team / Workspace management
//
// A company is a shared workspace: the owner can invite teammates by
// email, assign them "admin" (can also manage the team & billing) or
// "recruiter" (can post/manage jobs only) roles, and remove them later.
// Invites are token-based and matched by email on accept, so they work
// even if the invitee doesn't have an account yet.
// ════════════════════════════════════════════════════════════

const TEAM_LIMITS = { free: 3, pro: 10, enterprise: 50 }; // includes the owner

// Resolve the caller's role within a company: "owner" | "admin" | "recruiter" | null
// NOTE: `company.owner` and `member.user` may be either a raw ObjectId or a
// populated User document (e.g. getTeam populates them for display), so we
// have to unwrap `._id` when present rather than assuming a plain ObjectId.
const idOf = (ref) => (ref && ref._id ? ref._id.toString() : ref?.toString());

const getCompanyRole = (company, userId) => {
  const uid = userId.toString();
  if (idOf(company.owner) === uid) return "owner";
  const member = company.members.find((m) => idOf(m.user) === uid);
  return member ? member.role : null;
};

// Owner + admin-role members can manage the team; site admins can too.
const canManageTeam = (company, user) => {
  if (user.role === "admin") return true;
  const role = getCompanyRole(company, user._id);
  return role === "owner" || role === "admin";
};

const findManageableCompany = async (companyId, user) => {
  const company = await Company.findById(companyId);
  if (!company) return { error: { status: 404, message: "Company not found" } };
  if (!canManageTeam(company, user)) {
    return { error: { status: 403, message: "Only the company owner or a team admin can manage the team" } };
  }
  return { company };
};

// ─── Get Team (members + pending invites) ────────
exports.getTeam = async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id)
      .populate("owner", "name email avatar")
      .populate("members.user", "name email avatar");
    if (!company) return res.status(404).json({ success: false, message: "Company not found" });

    if (!canManageTeam(company, req.user)) {
      return res.status(403).json({ success: false, message: "Not authorized to view this company's team" });
    }

    const pendingInvites = company.invites
      .filter((i) => i.status === "pending")
      .map((i) => ({
        _id: i._id,
        email: i.email,
        role: i.role,
        status: i.expiresAt < new Date() ? "expired" : i.status,
        expiresAt: i.expiresAt,
        createdAt: i.createdAt,
        // Only exposed here — to the owner/admin managing the team — so
        // they can share the link directly if email delivery isn't set up.
        inviteUrl: `${process.env.CLIENT_URL}/invite/${i.token}`,
      }));

    res.json({
      success: true,
      data: {
        owner: company.owner,
        members: company.members,
        invites: pendingInvites,
        plan: company.plan,
        seatLimit: TEAM_LIMITS[company.plan] ?? TEAM_LIMITS.free,
        seatsUsed: 1 + company.members.length, // owner counts as a seat
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Invite a teammate ────────────────────────────
exports.inviteMember = async (req, res, next) => {
  try {
    const { company, error } = await findManageableCompany(req.params.id, req.user);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const email = req.body.email.toLowerCase().trim();
    const role = req.body.role || "recruiter";

    const ownerEmail = (await User.findById(company.owner).select("email")).email;
    if (email === ownerEmail.toLowerCase()) {
      return res.status(400).json({ success: false, message: "This person already owns the company" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser && company.members.some((m) => m.user.toString() === existingUser._id.toString())) {
      return res.status(400).json({ success: false, message: "This person is already on the team" });
    }

    const seatLimit = TEAM_LIMITS[company.plan] ?? TEAM_LIMITS.free;
    const pendingCount = company.invites.filter((i) => i.status === "pending" && i.expiresAt > new Date()).length;
    const seatsInUse = 1 + company.members.length + pendingCount;
    if (seatsInUse >= seatLimit) {
      return res.status(403).json({
        success: false,
        message: `Team seat limit reached for the ${company.plan} plan (${seatLimit} seats). Upgrade your plan to invite more teammates.`,
      });
    }

    const existingInvite = company.invites.find((i) => i.email === email && i.status === "pending" && i.expiresAt > new Date());
    if (existingInvite) {
      return res.status(400).json({ success: false, message: "An invite is already pending for this email" });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const invite = {
      email,
      role,
      token,
      invitedBy: req.user._id,
      status: "pending",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    };
    company.invites.push(invite);
    await company.save();

    const inviteUrl = `${process.env.CLIENT_URL}/invite/${token}`;
    await sendTeamInviteEmail({ email, company, role, inviterName: req.user.name, inviteUrl }).catch((e) =>
      logger.error("sendTeamInviteEmail failed", { message: e.message })
    );

    // If the invitee already has an account, nudge them with an in-app notification too.
    if (existingUser) {
      await createNotification(existingUser._id, {
        type: "team_invite_received",
        title: "You've been invited to a team",
        message: `${req.user.name} invited you to join "${company.name}" as ${role === "admin" ? "an" : "a"} ${role}.`,
        link: `/invite/${token}`,
        data: { companyId: company._id },
      });
    }

    await logActivity({
      actor: req.user,
      action: "team_member_invited",
      targetType: "CompanyInvite",
      targetId: company._id,
      targetLabel: `${email} → ${company.name}`,
      message: `${req.user.name} invited ${email} to join "${company.name}" as ${role}`,
      req,
    });

    res.status(201).json({ success: true, message: `Invite sent to ${email}`, data: { inviteUrl } });
  } catch (error) {
    next(error);
  }
};

// ─── Resend a pending invite (new token + expiry) ─
exports.resendInvite = async (req, res, next) => {
  try {
    const { company, error } = await findManageableCompany(req.params.id, req.user);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const invite = company.invites.id(req.params.inviteId);
    if (!invite || invite.status !== "pending") {
      return res.status(404).json({ success: false, message: "Pending invite not found" });
    }

    invite.token = crypto.randomBytes(32).toString("hex");
    invite.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await company.save();

    const inviteUrl = `${process.env.CLIENT_URL}/invite/${invite.token}`;
    await sendTeamInviteEmail({ email: invite.email, company, role: invite.role, inviterName: req.user.name, inviteUrl }).catch((e) =>
      logger.error("sendTeamInviteEmail failed", { message: e.message })
    );

    res.json({ success: true, message: `Invite resent to ${invite.email}`, data: { inviteUrl } });
  } catch (error) {
    next(error);
  }
};

// ─── Cancel a pending invite ──────────────────────
exports.cancelInvite = async (req, res, next) => {
  try {
    const { company, error } = await findManageableCompany(req.params.id, req.user);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const invite = company.invites.id(req.params.inviteId);
    if (!invite) return res.status(404).json({ success: false, message: "Invite not found" });

    invite.status = "revoked";
    await company.save();

    await logActivity({
      actor: req.user,
      action: "team_invite_cancelled",
      targetType: "CompanyInvite",
      targetId: company._id,
      targetLabel: `${invite.email} → ${company.name}`,
      message: `${req.user.name} cancelled the invite for ${invite.email} at "${company.name}"`,
      req,
    });

    res.json({ success: true, message: "Invite cancelled" });
  } catch (error) {
    next(error);
  }
};

// ─── Public preview of an invite (no auth required) ──
// Lets the accept page show "You've been invited to join X as Y" before
// the person logs in or creates an account.
exports.getInvitePreview = async (req, res, next) => {
  try {
    const company = await Company.findOne({ "invites.token": req.params.token }).select("name logo invites");
    if (!company) return res.status(404).json({ success: false, message: "Invite not found" });

    const invite = company.invites.find((i) => i.token === req.params.token);
    if (!invite) return res.status(404).json({ success: false, message: "Invite not found" });

    const isExpired = invite.expiresAt < new Date();
    res.json({
      success: true,
      data: {
        companyName: company.name,
        companyLogo: company.logo,
        email: invite.email,
        role: invite.role,
        status: isExpired && invite.status === "pending" ? "expired" : invite.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Accept an invite (must be logged in) ─────────
exports.acceptInvite = async (req, res, next) => {
  try {
    const company = await Company.findOne({ "invites.token": req.params.token });
    if (!company) return res.status(404).json({ success: false, message: "Invite not found" });

    const invite = company.invites.find((i) => i.token === req.params.token);
    if (!invite) return res.status(404).json({ success: false, message: "Invite not found" });

    if (invite.status !== "pending") {
      return res.status(400).json({ success: false, message: `This invite has already been ${invite.status}` });
    }
    if (invite.expiresAt < new Date()) {
      invite.status = "expired";
      await company.save();
      return res.status(400).json({ success: false, message: "This invite has expired. Ask the company owner to resend it." });
    }
    if (invite.email !== req.user.email.toLowerCase()) {
      return res.status(403).json({
        success: false,
        message: `This invite was sent to ${invite.email}. Log in with that email address to accept it.`,
      });
    }

    const alreadyMember =
      company.owner.toString() === req.user._id.toString() ||
      company.members.some((m) => m.user.toString() === req.user._id.toString());

    if (!alreadyMember) {
      company.members.push({ user: req.user._id, role: invite.role });
    }
    invite.status = "accepted";
    await company.save();

    // Team routes (posting/managing jobs) require the "employer" role.
    if (req.user.role !== "employer" && req.user.role !== "admin") {
      await User.findByIdAndUpdate(req.user._id, { role: "employer" });
    }

    await createNotification(company.owner, {
      type: "team_invite_accepted",
      title: "Invite accepted",
      message: `${req.user.name} joined "${company.name}" as ${invite.role}.`,
      link: "/employer/team",
      data: { companyId: company._id },
    });

    await logActivity({
      actor: req.user,
      action: "team_member_joined",
      targetType: "Company",
      targetId: company._id,
      targetLabel: company.name,
      message: `${req.user.name} joined "${company.name}" as ${invite.role}`,
      req,
    });

    res.json({ success: true, data: { companySlug: company.slug, companyName: company.name }, message: `You've joined ${company.name}!` });
  } catch (error) {
    next(error);
  }
};

// ─── Change a member's role ───────────────────────
exports.updateMemberRole = async (req, res, next) => {
  try {
    const { company, error } = await findManageableCompany(req.params.id, req.user);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    const member = company.members.find((m) => m.user.toString() === req.params.userId);
    if (!member) return res.status(404).json({ success: false, message: "Team member not found" });

    member.role = req.body.role;
    await company.save();

    await logActivity({
      actor: req.user,
      action: "team_member_role_updated",
      targetType: "Company",
      targetId: company._id,
      targetLabel: company.name,
      message: `${req.user.name} changed a teammate's role to ${req.body.role} at "${company.name}"`,
      req,
    });

    res.json({ success: true, data: member });
  } catch (error) {
    next(error);
  }
};

// ─── Remove a team member ─────────────────────────
exports.removeMember = async (req, res, next) => {
  try {
    const { company, error } = await findManageableCompany(req.params.id, req.user);
    if (error) return res.status(error.status).json({ success: false, message: error.message });

    if (company.owner.toString() === req.params.userId) {
      return res.status(400).json({ success: false, message: "The company owner can't be removed" });
    }

    const before = company.members.length;
    company.members = company.members.filter((m) => m.user.toString() !== req.params.userId);
    if (company.members.length === before) {
      return res.status(404).json({ success: false, message: "Team member not found" });
    }
    await company.save();

    await logActivity({
      actor: req.user,
      action: "team_member_removed",
      targetType: "Company",
      targetId: company._id,
      targetLabel: company.name,
      message: `${req.user.name} removed a teammate from "${company.name}"`,
      req,
    });

    res.json({ success: true, message: "Team member removed" });
  } catch (error) {
    next(error);
  }
};