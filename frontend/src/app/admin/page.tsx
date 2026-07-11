"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/store/auth.store";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, Suspense } from "react";
import { Users, Briefcase, Building2, BarChart3, CheckCircle2, XCircle, Star, Loader2, History, UserPlus, LogIn, UserX, UserCheck, FilePlus, FileEdit, Trash2, Send, RefreshCw, CreditCard } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { toast } from "sonner";
import Navbar from "@/components/layout/Navbar";
import api from "@/lib/api";
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from "recharts";

const BRAND = "#1A7F66";
const ROLE_COLORS: Record<string, string> = {
  jobseeker: "#1A7F66",
  employer: "#2983AE",
  admin: "#EC4613",
};

const ACTION_CONFIG: Record<string, { icon: any; color: string }> = {
  user_registered: { icon: UserPlus, color: "text-sky-600 bg-sky-50 dark:bg-sky-900/20" },
  user_login: { icon: LogIn, color: "text-gray-500 bg-gray-100 dark:bg-gray-800" },
  user_activated: { icon: UserCheck, color: "text-green-600 bg-green-50 dark:bg-green-900/20" },
  user_deactivated: { icon: UserX, color: "text-red-600 bg-red-50 dark:bg-red-900/20" },
  job_created: { icon: FilePlus, color: "text-brand-600 bg-brand-50 dark:bg-brand-900/20" },
  job_updated: { icon: FileEdit, color: "text-amber-600 bg-amber-50 dark:bg-amber-900/20" },
  job_deleted: { icon: Trash2, color: "text-red-600 bg-red-50 dark:bg-red-900/20" },
  job_approved: { icon: CheckCircle2, color: "text-green-600 bg-green-50 dark:bg-green-900/20" },
  job_rejected: { icon: XCircle, color: "text-red-600 bg-red-50 dark:bg-red-900/20" },
  job_featured_toggled: { icon: Star, color: "text-amber-600 bg-amber-50 dark:bg-amber-900/20" },
  company_created: { icon: Building2, color: "text-plum-600 bg-plum-50 dark:bg-plum-900/20" },
  company_approved: { icon: CheckCircle2, color: "text-green-600 bg-green-50 dark:bg-green-900/20" },
  company_subscription_updated: { icon: CreditCard, color: "text-plum-600 bg-plum-50 dark:bg-plum-900/20" },
  application_submitted: { icon: Send, color: "text-sky-600 bg-sky-50 dark:bg-sky-900/20" },
  application_status_changed: { icon: RefreshCw, color: "text-amber-600 bg-amber-50 dark:bg-amber-900/20" },
};

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Loader2 size={32} className="animate-spin text-brand-600" />
      </div>
    }>
      <AdminDashboardContent />
    </Suspense>
  );
}

function AdminDashboardContent() {
  const { user, isAuthenticated, hasHydrated } = useAuthStore();
  const router = useRouter();
  const qc = useQueryClient();
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab"); // null (overview) | "jobs" | "companies" | "users" | "activity"
  const showJobs = !tab || tab === "jobs";
  const showCompanies = !tab || tab === "companies";
  const showUsers = !tab || tab === "users";
  const showActivity = tab === "activity";
  const showOverviewExtras = !tab; // stats + category breakdown only on the full dashboard view

  useEffect(() => {
    if (!hasHydrated) return; // wait until persisted auth state has loaded
    if (!isAuthenticated) {
      router.replace("/auth/login");
    } else if (user?.role !== "admin") {
      router.replace("/dashboard");
    }
  }, [hasHydrated, isAuthenticated, user]);

  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => { const { data } = await api.get("/admin/stats"); return data.data; },
    enabled: hasHydrated && isAuthenticated && user?.role === "admin",
  });

  const { data: pendingJobsData, isLoading: jobsLoading } = useQuery({
    queryKey: ["pending-jobs"],
    queryFn: async () => { const { data } = await api.get("/admin/jobs/pending?limit=10"); return data; },
    enabled: hasHydrated && isAuthenticated && user?.role === "admin",
  });

  const { data: pendingCompaniesData } = useQuery({
    queryKey: ["pending-companies"],
    queryFn: async () => { const { data } = await api.get("/admin/companies/pending"); return data; },
    enabled: hasHydrated && isAuthenticated && user?.role === "admin",
  });

  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => { const { data } = await api.get("/admin/users?limit=10"); return data; },
    enabled: hasHydrated && isAuthenticated && user?.role === "admin",
  });

  const { data: activityData, isLoading: activityLoading } = useQuery({
    queryKey: ["admin-activity-logs"],
    queryFn: async () => { const { data } = await api.get("/admin/activity-logs?limit=30"); return data; },
    enabled: hasHydrated && isAuthenticated && user?.role === "admin" && showActivity,
  });

  const approveJob = useMutation({
    mutationFn: (id: string) => api.patch(`/admin/jobs/${id}/approve`),
    onSuccess: () => { toast.success("Job approved and published"); qc.invalidateQueries({ queryKey: ["pending-jobs"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); },
    onError: () => toast.error("Failed to approve job"),
  });

  const rejectJob = useMutation({
    mutationFn: (id: string) => api.patch(`/admin/jobs/${id}/reject`, { reason: "Does not meet posting guidelines" }),
    onSuccess: () => { toast.success("Job rejected"); qc.invalidateQueries({ queryKey: ["pending-jobs"] }); },
  });

  const approveCompany = useMutation({
    mutationFn: (id: string) => api.patch(`/admin/companies/${id}/approve`),
    onSuccess: () => { toast.success("Company approved"); qc.invalidateQueries({ queryKey: ["pending-companies"] }); qc.invalidateQueries({ queryKey: ["admin-stats"] }); },
  });

  const toggleFeatured = useMutation({
    mutationFn: (id: string) => api.patch(`/admin/jobs/${id}/featured`),
    onSuccess: () => { toast.success("Featured status updated"); qc.invalidateQueries({ queryKey: ["pending-jobs"] }); },
  });

  const toggleUserStatus = useMutation({
    mutationFn: (id: string) => api.patch(`/admin/users/${id}/toggle-status`),
    onSuccess: (res) => { toast.success(res.data.message ?? "User status updated"); qc.invalidateQueries({ queryKey: ["admin-users"] }); },
    onError: () => toast.error("Failed to update user status"),
  });

  const pendingJobs = pendingJobsData?.data ?? [];
  const pendingCompanies = pendingCompaniesData?.data ?? [];
  const users = usersData?.data ?? [];

  // Show loading while the persisted session loads and while checking auth
  if (!hasHydrated || !isAuthenticated || user?.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Loader2 size={32} className="animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold">
            {!tab ? "Admin Dashboard" : tab === "jobs" ? "Pending Jobs" : tab === "companies" ? "Pending Companies" : tab === "activity" ? "Activity Log" : "Users"}
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            {!tab ? "Platform overview and moderation" : tab === "jobs" ? "Review and approve job postings" : tab === "companies" ? "Review and approve company profiles" : tab === "activity" ? "Recent actions across the platform" : "Manage platform users"}
          </p>
        </div>

        {showOverviewExtras && stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: "Total users", value: stats.users.total, sub: `+${stats.users.newToday} today`, icon: Users, color: "text-sky-600" },
              { label: "Total jobs", value: stats.jobs.total, sub: `${stats.jobs.active} active`, icon: Briefcase, color: "text-brand-600" },
              { label: "Companies", value: stats.companies.total, sub: `${stats.companies.pending} pending`, icon: Building2, color: "text-plum-600" },
              { label: "Applications", value: stats.applications.total, icon: BarChart3, color: "text-green-600" },
            ].map(({ label, value, sub, icon: Icon, color }) => (
              <div key={label} className="card">
                <div className={`${color} mb-2`}><Icon size={20} /></div>
                <div className="text-2xl font-bold">{value?.toLocaleString()}</div>
                <div className="text-xs text-gray-400 mt-0.5">{label}</div>
                {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
              </div>
            ))}
          </div>
        )}

        <div className={`grid grid-cols-1 ${showJobs && showCompanies ? "lg:grid-cols-2" : ""} gap-6`}>
          {showJobs && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                Pending jobs
                {pendingJobs.length > 0 && (
                  <span className="badge bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">{pendingJobs.length}</span>
                )}
              </h2>
            </div>
            {jobsLoading ? (
              <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="card h-24 animate-pulse bg-gray-100 dark:bg-gray-800" />)}</div>
            ) : pendingJobs.length === 0 ? (
              <div className="card text-center py-10 text-gray-400 text-sm">No pending jobs</div>
            ) : (
              <div className="space-y-3">
                {pendingJobs.map((job: any) => (
                  <div key={job._id} className="card">
                    <div className="flex items-start gap-3">
                      {job.company?.logo ? (
                        <img src={job.company.logo} alt="" className="w-10 h-10 rounded-lg object-cover border border-gray-100 dark:border-gray-800 shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center text-brand-600 font-bold shrink-0">
                          {job.company?.name?.[0]}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">{job.title}</p>
                        <p className="text-xs text-gray-400">{job.company?.name} · {job.type} · {job.workMode}</p>
                        <p className="text-xs text-gray-400">Posted by: {job.postedBy?.name} ({job.postedBy?.email})</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">{formatDistanceToNow(new Date(job.createdAt), { addSuffix: true })}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-3">
                      <button onClick={() => approveJob.mutate(job._id)} disabled={approveJob.isPending}
                        className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-green-700 bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400 rounded-lg transition-colors disabled:opacity-50">
                        {approveJob.isPending ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
                        Approve
                      </button>
                      <button onClick={() => toggleFeatured.mutate(job._id)} disabled={toggleFeatured.isPending}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 dark:bg-amber-900/20 dark:text-amber-400 rounded-lg transition-colors">
                        <Star size={12} />Feature
                      </button>
                      <button onClick={() => rejectJob.mutate(job._id)} disabled={rejectJob.isPending}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 rounded-lg transition-colors">
                        <XCircle size={12} />Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}

          {showCompanies && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                Pending companies
                {pendingCompanies.length > 0 && (
                  <span className="badge bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">{pendingCompanies.length}</span>
                )}
              </h2>
            </div>
            {pendingCompanies.length === 0 ? (
              <div className="card text-center py-10 text-gray-400 text-sm">No pending companies</div>
            ) : (
              <div className="space-y-3">
                {pendingCompanies.map((company: any) => (
                  <div key={company._id} className="card">
                    <div className="flex items-start gap-3">
                      {company.logo ? (
                        <img src={company.logo} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-plum-50 dark:bg-plum-900/20 flex items-center justify-center text-plum-600 font-bold shrink-0">
                          {company.name[0]}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">{company.name}</p>
                        <p className="text-xs text-gray-400">{company.industry} · {company.size}</p>
                        <p className="text-xs text-gray-400">Owner: {company.owner?.name} ({company.owner?.email})</p>
                        {company.website && (
                          <a href={company.website} target="_blank" rel="noopener" className="text-[10px] text-brand-500 hover:underline">{company.website}</a>
                        )}
                      </div>
                    </div>
                    <button onClick={() => approveCompany.mutate(company._id)} disabled={approveCompany.isPending}
                      className="mt-3 w-full flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium text-green-700 bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400 rounded-lg transition-colors">
                      <CheckCircle2 size={12} />Approve company
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}
        </div>

        {showActivity && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Recent activity</h2>
          </div>
          {activityLoading ? (
            <div className="space-y-2">{[...Array(6)].map((_, i) => <div key={i} className="card h-14 animate-pulse bg-gray-100 dark:bg-gray-800" />)}</div>
          ) : (activityData?.data ?? []).length === 0 ? (
            <div className="card text-center py-10 text-gray-400 text-sm">No activity recorded yet</div>
          ) : (
            <div className="card p-0 divide-y divide-gray-100 dark:divide-gray-800">
              {activityData.data.map((log: any) => {
                const cfg = ACTION_CONFIG[log.action] || { icon: History, color: "text-gray-500 bg-gray-100 dark:bg-gray-800" };
                const Icon = cfg.icon;
                return (
                  <div key={log._id} className="flex items-start gap-3 px-4 py-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${cfg.color}`}>
                      <Icon size={14} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm">{log.message}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true })}
                        {log.actorRole && <span className="capitalize"> · {log.actorRole}</span>}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        )}

        {showUsers && (
        <div className="mt-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              Users
              {users.length > 0 && (
                <span className="badge bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400">{users.length}</span>
              )}
            </h2>
          </div>
          {usersLoading ? (
            <div className="card h-56 animate-pulse bg-gray-100 dark:bg-gray-800" />
          ) : (
            <div className="card overflow-x-auto p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-400 border-b border-gray-100 dark:border-gray-800">
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Joined</th>
                    <th className="px-4 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u: any) => (
                    <tr key={u._id} className="border-b border-gray-50 dark:border-gray-800/50 last:border-0">
                      <td className="px-4 py-3 font-medium whitespace-nowrap">{u.name}</td>
                      <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{u.email}</td>
                      <td className="px-4 py-3">
                        <span className="badge bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300 capitalize">{u.role}</span>
                      </td>
                      <td className="px-4 py-3">
                        {u.isActive ? (
                          <span className="badge bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400">Active</span>
                        ) : (
                          <span className="badge bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400">Deactivated</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-400 whitespace-nowrap">{formatDistanceToNow(new Date(u.createdAt), { addSuffix: true })}</td>
                      <td className="px-4 py-3 text-right">
                        {u.role === "admin" ? (
                          <span className="text-xs text-gray-300">—</span>
                        ) : (
                          <button
                            onClick={() => toggleUserStatus.mutate(u._id)}
                            disabled={toggleUserStatus.isPending}
                            className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50 ${
                              u.isActive
                                ? "text-red-600 bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400"
                                : "text-green-700 bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:text-green-400"
                            }`}>
                            {u.isActive ? "Deactivate" : "Activate"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        )}

        {showOverviewExtras && stats?.trends && (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="card lg:col-span-2">
              <h2 className="font-semibold mb-4">Signups &amp; jobs posted — last 14 days</h2>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={stats.trends.signups.map((d: any, i: number) => ({
                  date: format(new Date(d.date), "MMM d"),
                  signups: d.count,
                  jobsPosted: stats.trends.jobsPosted[i]?.count ?? 0,
                }))}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="signups" name="Signups" stroke={BRAND} strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="jobsPosted" name="Jobs posted" stroke="#EC4613" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <h2 className="font-semibold mb-4">Users by role</h2>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={stats.users.byRole.map((r: any) => ({ name: r._id, value: r.count }))}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={2}
                  >
                    {stats.users.byRole.map((r: any) => (
                      <Cell key={r._id} fill={ROLE_COLORS[r._id] || "#9CABA9"} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {showOverviewExtras && stats?.jobs?.byCategory?.length > 0 && (
          <div className="mt-6 card">
            <h2 className="font-semibold mb-4">Jobs by category</h2>
            <ResponsiveContainer width="100%" height={Math.max(160, stats.jobs.byCategory.length * 44)}>
              <BarChart
                data={stats.jobs.byCategory.map((c: any) => ({ category: c._id || "Uncategorized", count: c.count }))}
                layout="vertical"
                margin={{ left: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-gray-700" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="category" width={110} tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" fill={BRAND} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}