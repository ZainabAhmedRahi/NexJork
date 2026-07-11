"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth.store";
import { useMyApplications, useSocket } from "@/hooks";
import { Briefcase, Bookmark, User, Clock, CheckCircle2, XCircle, AlertCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import Navbar from "@/components/layout/Navbar";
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

export default function DashboardPage() {
  const { user, isAuthenticated } = useAuthStore();
  const router = useRouter();
  const { data, isLoading } = useMyApplications();
  useSocket();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/auth/login");
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Loader2 size={32} className="animate-spin text-brand-600" />
      </div>
    );
  }

  const apps = data?.data ?? [];
  const stats = {
    total: data?.pagination?.total ?? 0,
    active: apps.filter((a: any) => !["rejected", "withdrawn"].includes(a.status)).length,
    interviews: apps.filter((a: any) => a.status === "interview_scheduled").length,
    offers: apps.filter((a: any) => a.status === "offer_extended").length,
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold">Welcome back, {user?.name?.split(" ")[0]}!</h1>
          <p className="text-gray-500 text-sm mt-1">Track your job applications and stay organized</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total applications", value: stats.total, icon: Briefcase, color: "text-brand-600" },
            { label: "Active", value: stats.active, icon: Clock, color: "text-sky-600" },
            { label: "Interviews", value: stats.interviews, icon: User, color: "text-plum-600" },
            { label: "Offers", value: stats.offers, icon: CheckCircle2, color: "text-green-600" },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card">
              <div className={`${color} mb-2`}><Icon size={20} /></div>
              <div className="text-2xl font-bold">{value}</div>
              <div className="text-xs text-gray-400 mt-0.5">{label}</div>
            </div>
          ))}
        </div>

        <div className="flex gap-3 mb-8">
          <Link href="/jobs" className="btn-primary text-sm">Browse jobs</Link>
          <Link href="/profile" className="btn-secondary text-sm">Update profile</Link>
          <Link href="/dashboard/saved" className="btn-secondary text-sm gap-1.5"><Bookmark size={14} />Saved jobs</Link>
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">Recent applications</h2>
          {isLoading ? (
            <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="card h-20 animate-pulse bg-gray-100 dark:bg-gray-800" />)}</div>
          ) : apps.length === 0 ? (
            <div className="card text-center py-12">
              <Briefcase size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500 font-medium">No applications yet</p>
              <p className="text-gray-400 text-sm mt-1 mb-4">Start applying to jobs to track them here</p>
              <Link href="/jobs" className="btn-primary text-sm">Find jobs</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {apps.map((app: any) => {
                const cfg = STATUS_CONFIG[app.status as ApplicationStatus];
                const Icon = cfg.icon;
                return (
                  <Link
                    key={app._id}
                    href={app.job?.slug ? `/jobs/${app.job.slug}` : "#"}
                    className="card hover:border-brand-200 dark:hover:border-brand-800 transition-colors block"
                  >
                    <div className="flex items-start gap-4">
                      {app.company?.logo ? (
                        <img src={app.company.logo} alt={app.company.name} className="w-10 h-10 rounded-lg object-cover border border-gray-100 dark:border-gray-800 shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center text-brand-600 font-bold shrink-0">
                          {app.company?.name?.[0] || "?"}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-medium text-sm">{app.job?.title}</h3>
                            <p className="text-xs text-gray-500">{app.company?.name}</p>
                          </div>
                          <span className={`badge shrink-0 gap-1 ${cfg.color}`}>
                            <Icon size={11} />{cfg.label}
                          </span>
                        </div>
                        <div className="flex gap-3 mt-2 text-xs text-gray-400">
                          <span>{app.job?.workMode}</span>
                          <span>·</span>
                          <span>Applied {formatDistanceToNow(new Date(app.createdAt), { addSuffix: true })}</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
              {data?.pagination?.totalPages > 1 && (
                <Link href="/dashboard/applications" className="block text-center text-sm text-brand-600 hover:underline pt-2">
                  View all {data.pagination.total} applications →
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}