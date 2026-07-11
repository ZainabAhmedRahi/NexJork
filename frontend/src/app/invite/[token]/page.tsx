"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, Building2, CheckCircle2, XCircle, Clock } from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import api from "@/lib/api";
import type { InvitePreview } from "@/types";

export default function InviteAcceptPage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const { user, isAuthenticated, hasHydrated } = useAuthStore();
  const [accepted, setAccepted] = useState(false);

  const { data: invite, isLoading, error } = useQuery<InvitePreview>({
    queryKey: ["invite-preview", token],
    queryFn: async () => {
      const { data } = await api.get(`/companies/invites/${token}`);
      return data.data;
    },
  });

  const accept = useMutation({
    mutationFn: async () => api.post(`/companies/invites/${token}/accept`),
    onSuccess: (res) => {
      toast.success(res.data.message || "Invite accepted!");
      setAccepted(true);
      setTimeout(() => router.push("/employer/dashboard"), 1200);
    },
    onError: (err: any) => toast.error(err.response?.data?.message || "Failed to accept invite"),
  });

  const emailMismatch = isAuthenticated && invite && user?.email.toLowerCase() !== invite.email.toLowerCase();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <Link href="/" className="text-2xl font-bold text-brand-600">NexJork</Link>
        </div>

        <div className="card text-center">
          {isLoading ? (
            <div className="py-8"><Loader2 className="animate-spin text-brand-600 mx-auto" size={28} /></div>
          ) : error || !invite ? (
            <div className="py-6">
              <XCircle className="mx-auto text-red-400 mb-3" size={36} />
              <h1 className="text-lg font-semibold mb-1">Invite not found</h1>
              <p className="text-sm text-gray-500">This invite link is invalid. Ask the company owner to resend it.</p>
            </div>
          ) : invite.status === "expired" ? (
            <div className="py-6">
              <Clock className="mx-auto text-amber-400 mb-3" size={36} />
              <h1 className="text-lg font-semibold mb-1">This invite has expired</h1>
              <p className="text-sm text-gray-500">Ask {invite.companyName}'s owner to send you a new invite.</p>
            </div>
          ) : invite.status === "revoked" ? (
            <div className="py-6">
              <XCircle className="mx-auto text-red-400 mb-3" size={36} />
              <h1 className="text-lg font-semibold mb-1">This invite was cancelled</h1>
              <p className="text-sm text-gray-500">Ask {invite.companyName}'s owner for a new invite if this was unexpected.</p>
            </div>
          ) : invite.status === "accepted" || accepted ? (
            <div className="py-6">
              <CheckCircle2 className="mx-auto text-green-500 mb-3" size={36} />
              <h1 className="text-lg font-semibold mb-1">You're on the team!</h1>
              <p className="text-sm text-gray-500 mb-4">Taking you to your dashboard...</p>
            </div>
          ) : (
            <div className="py-6">
              {invite.companyLogo ? (
                <img src={invite.companyLogo} alt={invite.companyName} className="w-14 h-14 rounded-xl object-cover mx-auto mb-3" />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-plum-50 dark:bg-plum-900/20 flex items-center justify-center text-plum-600 mx-auto mb-3">
                  <Building2 size={24} />
                </div>
              )}
              <h1 className="text-lg font-semibold mb-1">Join {invite.companyName}</h1>
              <p className="text-sm text-gray-500 mb-1">
                You've been invited as a <strong className="capitalize">{invite.role}</strong>
              </p>
              <p className="text-xs text-gray-400 mb-6">Invited email: {invite.email}</p>

              {!hasHydrated ? (
                <Loader2 className="animate-spin text-brand-600 mx-auto" size={20} />
              ) : !isAuthenticated ? (
                <div className="space-y-2">
                  <p className="text-xs text-gray-500 mb-3">Log in or create an account with <strong>{invite.email}</strong> to accept.</p>
                  <Link href={`/auth/login?redirect=/invite/${token}`} className="btn-primary w-full justify-center">Log in to accept</Link>
                  <Link href={`/auth/register?redirect=/invite/${token}`} className="btn-secondary w-full justify-center">Create an account</Link>
                </div>
              ) : emailMismatch ? (
                <div className="text-sm bg-amber-50 dark:bg-amber-900/10 text-amber-700 dark:text-amber-400 rounded-lg p-3">
                  You're logged in as <strong>{user?.email}</strong>, but this invite was sent to <strong>{invite.email}</strong>.
                  Log out and sign in with the invited address to accept.
                </div>
              ) : (
                <button onClick={() => accept.mutate()} disabled={accept.isPending} className="btn-primary w-full justify-center">
                  {accept.isPending ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                  Accept invite
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
