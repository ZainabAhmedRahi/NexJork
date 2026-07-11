"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/store/auth.store";
import { useSocket } from "@/hooks";
import { Briefcase, Users, Eye, PlusCircle, Building2, TrendingUp, Loader2 } from "lucide-react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import Navbar from "@/components/layout/Navbar";
import api from "@/lib/api";

export default function EmployerDashboardPage() {
  const { user, isAuthenticated } = useAuthStore();
  const router = useRouter();
  useSocket();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/auth/login");
    } else if (user?.role !== "employer" && user?.role !== "admin") {
      router.replace("/dashboard");
    }
  }, [isAuthenticated, user]);

  const { data: jobsData, isLoading: jobsLoading } = useQuery({
    queryKey: ["employer-jobs"],
    queryFn: async () => {
      const { data } = await api.get("/jobs/employer/my-jobs?limit=5");
      return data;
    },
    enabled: isAuthenticated,
  });

  const { data: company } = useQuery({
    queryKey: ["my-company"],
    queryFn: async () => {
      const { data } = await api.get("/companies/mine");
      return data.data;
    },
    enabled: isAuthenticated,
    retry: false,
  });

  if (!isAuthenticated || (user?.role !== "employer" && user?.role !== "admin")) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Loader2 size={32} className="animate-spin text-brand-600" />
      </div>
    );
  }

  const jobs = jobsData?.data ?? [];
  const totalViews = jobs.reduce((sum: number, j: any) => sum + (j.views || 0), 0);
  const totalApps = jobs.reduce((sum: number, j: any) => sum + (j.applicationCount || 0), 0);
  const activeJobs = jobs.filter((j: any) => j.status === "active").length;

  const STATUS_COLOR: Record<string, string> = {
    active: "text-green-600 bg-green-50 dark:bg-green-900/20 dark:text-green-400",
    pending: "text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20 dark:text-yellow-400",
    closed: "text-gray-500 bg-gray-100 dark:bg-gray-800",
    expired: "text-red-500 bg-red-50 dark:bg-red-900/20",
    draft: "text-sky-500 bg-sky-50 dark:bg-sky-900/20",
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold">Employer Dashboard</h1>
            <p className="text-gray-500 text-sm mt-1">
              {company ? `Managing jobs for ${company.name}` : "Manage your job postings and applicants"}
            </p>
          </div>
          <Link href="/employer/post-job" className="btn-primary gap-2">
            <PlusCircle size={16} /> Post a job
          </Link>
        </div>

        {!company && (
          <div className="card border-amber-200 bg-amber-50 dark:bg-amber-900/10 dark:border-amber-800 mb-6">
            <div className="flex items-center gap-3">
              <Building2 size={20} className="text-amber-600 shrink-0" />
              <div>
                <p className="text-sm font-medium text-amber-800 dark:text-amber-300">Company profile required</p>
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">You need a company profile before posting jobs.</p>
              </div>
              <Link href="/employer/company" className="btn-primary ml-auto text-xs py-1.5 px-3 shrink-0">Create company</Link>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Active jobs", value: activeJobs, icon: Briefcase, color: "text-brand-600" },
            { label: "Total applicants", value: totalApps, icon: Users, color: "text-sky-600" },
            { label: "Total views", value: totalViews, icon: Eye, color: "text-plum-600" },
            { label: "Posts remaining", value: company ? (company.jobPostsLimit - company.jobPostsUsed) : "—", icon: TrendingUp, color: "text-green-600" },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card">
              <div className={`${color} mb-2`}><Icon size={20} /></div>
              <div className="text-2xl font-bold">{value}</div>
              <div className="text-xs text-gray-400 mt-0.5">{label}</div>
            </div>
          ))}
        </div>

        {company && (
          <div className="card mb-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium capitalize">{company.plan} Plan</p>
              <p className="text-xs text-gray-400 mt-0.5">
                {company.jobPostsUsed} / {company.jobPostsLimit} job posts used this month
              </p>
              <div className="w-48 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full mt-2">
                <div className="h-full bg-brand-500 rounded-full" style={{ width: `${Math.min(100, (company.jobPostsUsed / company.jobPostsLimit) * 100)}%` }} />
              </div>
            </div>
            <Link href="/pricing" className="btn-primary text-sm">
              {company.plan === "free" ? "Upgrade to Pro" : "Manage plan"}
            </Link>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Your job posts</h2>
            <Link href="/employer/jobs" className="text-sm text-brand-600 hover:underline">View all →</Link>
          </div>

          {jobsLoading ? (
            <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="card h-16 animate-pulse bg-gray-100 dark:bg-gray-800" />)}</div>
          ) : jobs.length === 0 ? (
            <div className="card text-center py-12">
              <Briefcase size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500 font-medium">No jobs posted yet</p>
              <p className="text-gray-400 text-sm mt-1 mb-4">Post your first job and start receiving applications</p>
              <Link href="/employer/post-job" className="btn-primary text-sm">Post a job</Link>
            </div>
          ) : (
            <div className="card overflow-x-auto p-0">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Job</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Status</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Applicants</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">Views</th>
                    <th className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {jobs.map((job: any) => (
                    <tr key={job._id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="px-4 py-3">
                        <p className="font-medium truncate max-w-[200px]">{job.title}</p>
                        <p className="text-xs text-gray-400">{formatDistanceToNow(new Date(job.createdAt), { addSuffix: true })}</p>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <span className={`badge capitalize ${STATUS_COLOR[job.status] || "bg-gray-100 text-gray-600"}`}>{job.status}</span>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
                          <Users size={13} />{job.applicationCount}
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
                          <Eye size={13} />{job.views}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Link href={`/employer/jobs/${job._id}/applications`} className="text-xs text-brand-600 hover:underline">Applicants</Link>
                          <Link href={`/employer/jobs/${job._id}/edit`} className="text-xs text-gray-500 hover:underline">Edit</Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}