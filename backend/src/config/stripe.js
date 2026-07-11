const Stripe = require("stripe");

// ─── Stripe — test mode, no card required for a Stripe account,  ─
// just a free sign-up at https://dashboard.stripe.com/register.
// Test secret key looks like sk_test_..., found under Developers > API keys.
let stripe = null;
if (process.env.STRIPE_SECRET_KEY) {
  stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
}

class StripeNotConfiguredError extends Error {
  constructor() {
    super("Payments aren't configured on this server (missing STRIPE_SECRET_KEY).");
    this.statusCode = 503;
  }
}

function requireStripe() {
  if (!stripe) throw new StripeNotConfiguredError();
  return stripe;
}

// Maps our internal plan ids to Stripe Price ids (create these once in the
// Stripe Dashboard: Product catalog > Add product > monthly recurring price).
const PRICE_IDS = {
  pro: process.env.STRIPE_PRICE_PRO,
  enterprise: process.env.STRIPE_PRICE_ENTERPRISE,
};

module.exports = { requireStripe, StripeNotConfiguredError, PRICE_IDS };