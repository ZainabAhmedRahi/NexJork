"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Loader2, UserPlus, Mail, Crown, X, RotateCw, Trash2, Users, Copy, Check,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import Navbar from "@/components/layout/Navbar";
import { useAuthStore } from "@/store/auth.store";
import api from "@/lib/api";
import type { CompanyTeam } from "@/types";

const ROLE_LABEL: Record<string, string> = { admin: "Admin", recruiter: "Recruiter" };
const ROLE_HINT: Record<string, string> = {
  admin: "Can manage jobs, applicants, and the team",
  recruiter: "Can post and manage their own jobs",
};

export default function TeamPage() {
  const { user, isAuthenticated } = useAuthStore();
  const router = useRouter();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "recruiter">("recruiter");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyLink = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      toast.success("Invite link copied");
      setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 2000);
    } catch {
      toast.error("Couldn't copy — copy the link manually");
    }
  };

  useEffect(() => {
    if (!isAuthenticated) router.replace("/auth/login");
    else if (user?.role !== "employer" && user?.role !== "admin") router.replace("/dashboard");
  }, [isAuthenticated, user]);

  const { data: company, isLoading: companyLoading } = useQuery({
    queryKey: ["my-company"],
    queryFn: async () => {
      const { data } = await api.get("/companies/mine");
      return data.data;
    },
    enabled: isAuthenticated,
    retry: false,
  });

  const { data: team, isLoading: teamLoading } = useQuery<CompanyTeam>({
    queryKey: ["company-team", company?._id],
    queryFn: async () => {
      const { data } = await api.get(`/companies/${company._id}/team`);
      return data.data;
    },
    enabled: !!company?._id,
  });

  const invite = useMutation({
    mutationFn: async () => api.post(`/companies/${company._id}/invites`, { email, role }),
    onSuccess: async (res) => {
      const url = res.data?.data?.inviteUrl;
      setEmail("");
      qc.invalidateQueries({ queryKey: ["company-team", company?._id] });
      if (url) {
        try {
          await navigator.clipboard.writeText(url);
          toast.success("Invite link copied — paste it to your teammate", { duration: 6000 });
        } catch {
          toast.success(`Invite created: ${url}`, { duration: 10000 });
        }
      } else {
        toast.success(`Invite sent to ${email}`);
      }
    },
    onError: (err: any) => toast.error(err.response?.data?.message || "Failed to send invite"),
  });

  const resend = useMutation({
    mutationFn: async (inviteId: string) => api.post(`/companies/${company._id}/invites/${inviteId}/resend`),
    onSuccess: async (res) => {
      const url = res.data?.data?.inviteUrl;
      qc.invalidateQueries({ queryKey: ["company-team", company?._id] });
      if (url) {
        try {
          await navigator.clipboard.writeText(url);
          toast.success("Invite link copied", { duration: 6000 });
        } catch {
          toast.success(`Invite refreshed: ${url}`, { duration: 10000 });
        }
      } else {
        toast.success("Invite resent");
      }
    },
    onError: (err: any) => toast.error(err.response?.data?.message || "Failed to resend invite"),
  });

  const cancelInvite = useMutation({
    mutationFn: async (inviteId: string) => api.delete(`/companies/${company._id}/invites/${inviteId}`),
    onSuccess: () => { toast.success("Invite cancelled"); qc.invalidateQueries({ queryKey: ["company-team", company?._id] }); },
    onError: (err: any) => toast.error(err.response?.data?.message || "Failed to cancel invite"),
  });

  const changeRole = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) =>
      api.patch(`/companies/${company._id}/members/${userId}`, { role }),
    onSuccess: () => { toast.success("Role updated"); qc.invalidateQueries({ queryKey: ["company-team", company?._id] }); },
    onError: (err: any) => toast.error(err.response?.data?.message || "Failed to update role"),
  });

  const removeMember = useMutation({
    mutationFn: async (userId: string) => api.delete(`/companies/${company._id}/members/${userId}`),
    onSuccess: () => { toast.success("Removed from team"); qc.invalidateQueries({ queryKey: ["company-team", company?._id] }); },
    onError: (err: any) => toast.error(err.response?.data?.message || "Failed to remove teammate"),
  });

  if (!isAuthenticated || (user?.role !== "employer" && user?.role !== "admin")) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Loader2 size={32} className="animate-spin text-brand-600" />
      </div>
    );
  }

  if (companyLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <Navbar />
        <div className="flex items-center justify-center h-64">
          <Loader2 className="animate-spin text-brand-600" size={32} />
        </div>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <Users size={40} className="mx-auto text-gray-300 mb-3" />
          <h1 className="text-xl font-bold mb-2">Create your company first</h1>
          <p className="text-gray-500 text-sm mb-6">You need a company profile before you can invite teammates.</p>
          <a href="/employer/company" className="btn-primary inline-flex">Set up company</a>
        </div>
      </div>
    );
  }

  const seatsFull = team ? team.seatsUsed >= team.seatLimit : false;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-2xl font-bold">Team</h1>
          {team && (
            <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
              {team.seatsUsed}/{team.seatLimit} seats · {team.plan} plan
            </span>
          )}
        </div>
        <p className="text-gray-500 text-sm mb-6">
          Invite teammates to help post jobs and manage applicants for <strong>{company.name}</strong>.
        </p>

        {/* Invite form */}
        <div className="card mb-6 space-y-3">
          <h2 className="font-semibold text-sm text-gray-500 uppercase tracking-wider">Invite a teammate</h2>
          <form
            onSubmit={(e) => { e.preventDefault(); if (email.trim()) invite.mutate(); }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <div className="relative flex-1">
              <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teammate@company.com"
                className="input pl-9"
              />
            </div>
            <select value={role} onChange={(e) => setRole(e.target.value as "admin" | "recruiter")} className="input sm:w-40">
              <option value="recruiter">Recruiter</option>
              <option value="admin">Admin</option>
            </select>
            <button type="submit" disabled={invite.isPending || seatsFull} className="btn-primary shrink-0 justify-center">
              {invite.isPending ? <Loader2 size={15} className="animate-spin" /> : <UserPlus size={15} />}
              Send invite
            </button>
          </form>
          <p className="text-xs text-gray-400">{ROLE_HINT[role]}</p>
          {seatsFull && (
            <p className="text-xs text-amber-600">
              You've reached the seat limit for the {team?.plan} plan.{" "}
              <a href="/pricing" className="underline">Upgrade</a> to invite more teammates.
            </p>
          )}
        </div>

        {teamLoading ? (
          <div className="flex justify-center py-10"><Loader2 className="animate-spin text-brand-600" size={28} /></div>
        ) : (
          <>
            {/* Members */}
            <div className="card mb-6">
              <h2 className="font-semibold text-sm text-gray-500 uppercase tracking-wider mb-3">
                Members ({1 + (team?.members?.length ?? 0)})
              </h2>
              <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                {/* Owner */}
                {team?.owner && (
                  <li className="flex items-center gap-3 py-3">
                    {team.owner.avatar ? (
                      <img src={team.owner.avatar} alt={team.owner.name} className="w-9 h-9 rounded-full object-cover" />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 flex items-center justify-center text-sm font-bold">
                        {team.owner.name[0]?.toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{team.owner.name}</p>
                      <p className="text-xs text-gray-400 truncate">{team.owner.email}</p>
                    </div>
                    <span className="badge bg-amber-50 text-amber-600 dark:bg-amber-900/20 flex items-center gap-1">
                      <Crown size={11} /> Owner
                    </span>
                  </li>
                )}

                {/* Members */}
                {team?.members?.map((m) => (
                  <li key={m.user._id} className="flex items-center gap-3 py-3">
                    {m.user.avatar ? (
                      <img src={m.user.avatar} alt={m.user.name} className="w-9 h-9 rounded-full object-cover" />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 flex items-center justify-center text-sm font-bold">
                        {m.user.name[0]?.toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{m.user.name}</p>
                      <p className="text-xs text-gray-400 truncate">{m.user.email}</p>
                    </div>
                    <select
                      value={m.role}
                      onChange={(e) => changeRole.mutate({ userId: m.user._id, role: e.target.value })}
                      className="text-xs border border-gray-200 dark:border-gray-700 bg-transparent rounded-lg px-2 py-1"
                    >
                      <option value="recruiter">Recruiter</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      onClick={() => { if (confirm(`Remove ${m.user.name} from the team?`)) removeMember.mutate(m.user._id); }}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg"
                      aria-label="Remove teammate"
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}

                {!team?.members?.length && (
                  <li className="py-4 text-sm text-gray-400 text-center">No teammates yet — invite someone above.</li>
                )}
              </ul>
            </div>

            {/* Pending invites */}
            {!!team?.invites?.length && (
              <div className="card">
                <h2 className="font-semibold text-sm text-gray-500 uppercase tracking-wider mb-1">Pending invites</h2>
                <p className="text-xs text-gray-400 mb-3">
                  If your teammate didn't get the email, copy the link and send it yourself (Slack, WhatsApp, etc.).
                </p>
                <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                  {team.invites.map((inv) => (
                    <li key={inv._id} className="flex items-center gap-3 py-3">
                      <div className="w-9 h-9 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-400">
                        <Mail size={15} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{inv.email}</p>
                        <p className="text-xs text-gray-400">
                          {ROLE_LABEL[inv.role]} ·{" "}
                          {inv.status === "expired" ? (
                            <span className="text-red-500">expired</span>
                          ) : (
                            `expires ${formatDistanceToNow(new Date(inv.expiresAt), { addSuffix: true })}`
                          )}
                        </p>
                      </div>
                      <button
                        onClick={() => copyLink(inv._id, inv.inviteUrl)}
                        className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/10 rounded-lg"
                        aria-label="Copy invite link"
                        title="Copy invite link"
                      >
                        {copiedId === inv._id ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                      </button>
                      <button
                        onClick={() => resend.mutate(inv._id)}
                        disabled={resend.isPending}
                        className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/10 rounded-lg"
                        aria-label="Resend invite"
                        title="Resend invite email"
                      >
                        <RotateCw size={14} />
                      </button>
                      <button
                        onClick={() => cancelInvite.mutate(inv._id)}
                        disabled={cancelInvite.isPending}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg"
                        aria-label="Cancel invite"
                        title="Cancel invite"
                      >
                        <X size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
