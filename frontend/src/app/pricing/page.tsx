"use client";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Check, Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { useAuthStore } from "@/store/auth.store";
import api from "@/lib/api";

const PLANS = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Get started and post your first roles.",
    features: [
      "5 active job posts",
      "Standard job listing placement",
      "Applicant tracking",
      "Email notifications",
    ],
    cta: "Get started",
  },
  {
    id: "pro",
    name: "Pro",
    price: "$49",
    period: "/month",
    description: "For growing teams hiring regularly.",
    features: [
      "25 active job posts",
      "Featured & priority listing placement",
      "Applicant tracking + bulk actions",
      "Company profile verification badge",
      "Priority support",
    ],
    cta: "Upgrade to Pro",
    highlighted: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: "$199",
    period: "/month",
    description: "For high-volume hiring across teams.",
    features: [
      "Unlimited job posts",
      "Dedicated account manager",
      "Custom integrations & API access",
      "Team seats & role permissions",
      "SLA-backed support",
    ],
    cta: "Upgrade to Enterprise",
  },
];

function PricingPageInner() {
  const { isAuthenticated, user } = useAuthStore();
  const qc = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [switchingFree, setSwitchingFree] = useState(false);
  const [checkingOutPlan, setCheckingOutPlan] = useState<string | null>(null);

  const { data: adminContact } = useQuery({
    queryKey: ["admin-contact"],
    queryFn: async () => {
      const { data } = await api.get("/public/admin-contact");
      return data.data as { email: string; phone: string | null };
    },
    retry: false,
  });

  const { data: company } = useQuery({
    queryKey: ["my-company"],
    queryFn: async () => {
      const { data } = await api.get("/companies/mine");
      return data.data;
    },
    enabled: isAuthenticated && user?.role === "employer",
    retry: false,
  });

  // Handle redirect back from Stripe Checkout (?checkout=success&session_id=...)
  useEffect(() => {
    const checkout = searchParams.get("checkout");
    const sessionId = searchParams.get("session_id");

    if (checkout === "cancelled") {
      toast("Checkout cancelled — no charge was made.");
      router.replace("/pricing");
      return;
    }

    if (checkout === "success" && sessionId && company?._id) {
      (async () => {
        try {
          const { data } = await api.get(
            `/companies/${company._id}/checkout-session/confirm`,
            { params: { session_id: sessionId } }
          );
          toast.success(`You're now on the ${data.data.plan} plan!`);
          qc.invalidateQueries({ queryKey: ["my-company"] });
        } catch (err: any) {
          toast.error(err.response?.data?.message || "Couldn't confirm your subscription.");
        } finally {
          router.replace("/pricing");
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, company?._id]);

  const switchToFree = useMutation({
    mutationFn: () => api.patch(`/companies/${company._id}/plan`, { plan: "free" }),
    onMutate: () => setSwitchingFree(true),
    onSuccess: () => {
      toast.success("You're now on the Free plan");
      qc.invalidateQueries({ queryKey: ["my-company"] });
    },
    onError: () => toast.error("Couldn't update your plan. Please try again."),
    onSettled: () => setSwitchingFree(false),
  });

  const startCheckout = useMutation({
    mutationFn: async (plan: string) => {
      const { data } = await api.post(`/companies/${company._id}/checkout-session`, { plan });
      return data.data.url as string;
    },
    onMutate: (plan) => setCheckingOutPlan(plan),
    onSuccess: (url) => {
      window.location.href = url; // hand off to Stripe's hosted Checkout page
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Couldn't start checkout. Please try again.");
      setCheckingOutPlan(null);
    },
  });

  const handleSelect = (plan: (typeof PLANS)[number]) => {
    if (!isAuthenticated) return; // handled by Link below
    if (user?.role !== "employer") {
      toast.error("Only employer accounts can change plans");
      return;
    }
    if (!company) {
      toast.error("Create a company profile first");
      return;
    }
    if (plan.id === "free") {
      switchToFree.mutate();
    } else {
      startCheckout.mutate(plan.id);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-950">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 py-16 flex-1 w-full">
        <div className="text-center max-w-xl mx-auto mb-12">
          <h1 className="text-3xl md:text-4xl font-bold">Simple, transparent pricing</h1>
          <p className="text-gray-500 mt-3">
            Choose the plan that fits how often you're hiring. Upgrade or downgrade anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {PLANS.map((plan) => {
            const isCurrent = company?.plan === plan.id;
            const isFreeLoading = plan.id === "free" && switchingFree;
            const isCheckoutLoading = checkingOutPlan === plan.id && startCheckout.isPending;

            return (
              <div
                key={plan.id}
                className={`card relative flex flex-col ${
                  plan.highlighted
                    ? "border-brand-500 dark:border-brand-500 shadow-lg shadow-brand-500/10 md:-translate-y-2"
                    : ""
                }`}
              >
                {plan.highlighted && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 badge bg-brand-600 text-white text-[11px] flex items-center gap-1">
                    <Sparkles size={11} />Most popular
                  </span>
                )}

                <h2 className="text-lg font-semibold">{plan.name}</h2>
                <p className="text-gray-500 text-sm mt-1 mb-4">{plan.description}</p>

                <div className="mb-5">
                  <span className="text-3xl font-bold">{plan.price}</span>
                  {plan.period && <span className="text-gray-400 text-sm ml-1">{plan.period}</span>}
                </div>

                <ul className="space-y-2.5 mb-6 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-gray-600 dark:text-gray-300">
                      <Check size={15} className="text-brand-600 shrink-0 mt-0.5" />
                      {f}
                    </li>
                  ))}
                </ul>

                {isCurrent ? (
                  <span className="btn-secondary w-full justify-center cursor-default opacity-70">
                    Current plan
                  </span>
                ) : !isAuthenticated ? (
                  <Link
                    href="/auth/register?role=employer"
                    className={`w-full justify-center ${plan.highlighted ? "btn-primary" : "btn-secondary"}`}
                  >
                    {plan.cta}
                  </Link>
                ) : (
                  <button
                    onClick={() => handleSelect(plan)}
                    disabled={switchToFree.isPending || startCheckout.isPending}
                    className={`w-full justify-center ${plan.highlighted ? "btn-primary" : "btn-secondary"}`}
                  >
                    {(isFreeLoading || isCheckoutLoading) ? <Loader2 size={14} className="animate-spin" /> : null}
                    {isCheckoutLoading ? "Redirecting to checkout..." : plan.cta}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Paid plans are billed securely through Stripe (test mode) — your card details
          are entered on Stripe's page and never touch our servers.
        </p>

        <p className="text-center text-xs text-gray-400 mt-3">
          {adminContact ? (
            <>
              Need something else? Reach us at {adminContact.email}
              {adminContact.phone ? ` or ${adminContact.phone}` : ""}.
            </>
          ) : (
            "Need something else? Contact your account admin for details."
          )}
        </p>
      </div>

      <Footer />
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense fallback={null}>
      <PricingPageInner />
    </Suspense>
  );
}