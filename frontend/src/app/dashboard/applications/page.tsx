"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import {
  Briefcase, ArrowLeft, Loader2, Clock, CheckCircle2, XCircle, AlertCircle, X,
} from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import Navbar from "@/components/layout/Navbar";
import api from "@/lib/api";
import type { ApplicationStatus } from "@/types";

const STATUS_CONFIG: Record<ApplicationStatus, { label: string; color: string; icon: typeof CheckCircle2 }> = {
  applied: { label: "Applied", color: "text-sky-600 bg-sky-50 dark:bg-sky-900/20 dark:text-sky-400", icon: Clock },
  under_review: { label: "Under review", color: "text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20 dark:text-yellow-400", icon: AlertCircle },
  shortlisted: { label: "Shortlisted", color: "text-plum-600 bg-plum-50 dark:bg-plum-900/20 dark:text-plum-400", icon: CheckCircle2 },
  interview_scheduled: { label: "Interview", color: "text-brand-600 bg-brand-50 dark:bg-brand-900/20 dark:text-brand-400", icon: CheckCircle2 },
  interviewed: { label: "Interviewed", color: "text-brand-600 bg-brand-50", icon: CheckCircle2 },
  offer_extended: { label: "Offer received!", color: "text-green-600 bg-green-50 dark:bg-green-900/20 dark:text-green-400", icon: CheckCircle2 },
  hired: { label: "Hired! 🎉", color: "text-green-700 bg-green-100 dark:bg-green-900/30 dark:text-green-300", icon: CheckCircle2 },
  rejected: { label: "Not selected", color: "text-red-500 bg-red-50 dark:bg-red-900/20 dark:text-red-400", icon: XCircle },
  withdrawn: { label: "Withdrawn", color: "text-gray-500 bg-gray-100 dark:bg-gray-800", icon: XCircle },
};

const FILTERS: { value: ApplicationStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "applied", label: "Applied" },
  { value: "under_review", label: "Under review" },
  { value: "shortlisted", label: "Shortlisted" },
  { value: "interview_scheduled", label: "Interview" },
  { value: "offer_extended", label: "Offers" },
  { value: "rejected", label: "Rejected" },
  { value: "withdrawn", label: "Withdrawn" },
];

export default function ApplicationsPage() {
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<ApplicationStatus | "all">("all");

  useEffect(() => {
    if (!isAuthenticated) router.replace("/auth/login");
  }, [isAuthenticated]);

  useEffect(() => { setPage(1); }, [status]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["my-applications-full", page, status],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: "10" });
      if (status !== "all") params.set("status", status);
      const { data } = await api.get(`/applications/my?${params.toString()}`);
      return data; // { success, data, pagination }
    },
    enabled: isAuthenticated,
  });

  const withdraw = useMutation({
    mutationFn: (id: string) => api.patch(`/applications/${id}/withdraw`),
    onSuccess: () => {
      toast.success("Application withdrawn");
      qc.invalidateQueries({ queryKey: ["my-applications-full"] });
      qc.invalidateQueries({ queryKey: ["my-applications"] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || "Failed to withdraw application"),
  });

  const apps = data?.data ?? [];
  const pagination = data?.pagination;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Loader2 size={32} className="animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-brand-600 mb-6">
          <ArrowLeft size={14} />Back to dashboard
        </Link>

        <div className="mb-6">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Briefcase size={22} className="text-brand-600" />Your applications
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            {pagination?.total ? `${pagination.total} application${pagination.total === 1 ? "" : "s"} total` : "Track every job you've applied to"}
          </p>
        </div>

        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          {FILTERS.map(f => (
            <button
              key={f.value}
              onClick={() => setStatus(f.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                status === f.value
                  ? "bg-brand-600 text-white"
                  : "bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:border-brand-300"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => <div key={i} className="card h-24 animate-pulse bg-gray-100 dark:bg-gray-800" />)}
          </div>
        ) : isError ? (
          <div className="card text-center py-12">
            <p className="text-gray-500 font-medium">Couldn't load your applications</p>
            <p className="text-gray-400 text-sm mt-1">Please try refreshing the page</p>
          </div>
        ) : apps.length === 0 ? (
          <div className="card text-center py-12">
            <Briefcase size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">
              {status === "all" ? "No applications yet" : `No ${FILTERS.find(f => f.value === status)?.label.toLowerCase()} applications`}
            </p>
            <p className="text-gray-400 text-sm mt-1 mb-4">Start applying to jobs to track them here</p>
            <Link href="/jobs" className="btn-primary text-sm">Find jobs</Link>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {apps.map((app: any) => {
                const cfg = STATUS_CONFIG[app.status as ApplicationStatus];
                const Icon = cfg.icon;
                const canWithdraw = !["hired", "rejected", "withdrawn"].includes(app.status);
                return (
                  <div key={app._id} className="card">
                    <div className="flex items-start gap-4">
                      <Link href={app.job?.slug ? `/jobs/${app.job.slug}` : "#"} className="shrink-0">
                        {app.company?.logo ? (
                          <img src={app.company.logo} alt={app.company.name} className="w-10 h-10 rounded-lg object-cover border border-gray-100 dark:border-gray-800" />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center text-brand-600 font-bold">
                            {app.company?.name?.[0] || "?"}
                          </div>
                        )}
                      </Link>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <Link href={app.job?.slug ? `/jobs/${app.job.slug}` : "#"} className="min-w-0">
                            <h3 className="font-medium text-sm hover:text-brand-600 truncate">{app.job?.title}</h3>
                            <p className="text-xs text-gray-500">{app.company?.name}</p>
                          </Link>
                          <span className={`badge shrink-0 gap-1 ${cfg.color}`}>
                            <Icon size={11} />{cfg.label}
                          </span>
                        </div>
                        <div className="flex items-center justify-between mt-2">
                          <div className="flex gap-3 text-xs text-gray-400">
                            <span>{app.job?.workMode}</span>
                            <span>·</span>
                            <span>Applied {formatDistanceToNow(new Date(app.createdAt), { addSuffix: true })}</span>
                          </div>
                          {canWithdraw && (
                            <button
                              onClick={() => {
                                if (confirm("Withdraw this application? This can't be undone.")) withdraw.mutate(app._id);
                              }}
                              disabled={withdraw.isPending}
                              className="text-xs text-gray-400 hover:text-red-500 flex items-center gap-1 shrink-0"
                            >
                              <X size={12} />Withdraw
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {pagination?.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="btn-secondary text-xs py-1.5 px-3 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="text-xs text-gray-400">Page {pagination.page} of {pagination.totalPages}</span>
                <button
                  onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                  disabled={page >= pagination.totalPages}
                  className="btn-secondary text-xs py-1.5 px-3 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}