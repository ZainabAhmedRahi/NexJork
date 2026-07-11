"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import {
  Bell, ArrowLeft, Loader2, CheckCheck,
  Briefcase, MessageSquare, Eye, CalendarClock, Gift, PartyPopper, Info,
  Building2, UserPlus,
} from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import Navbar from "@/components/layout/Navbar";
import api from "@/lib/api";

const TYPE_ICON: Record<string, any> = {
  application_received: Briefcase,
  application_status_changed: Briefcase,
  job_approved: CheckCheck,
  job_rejected: Info,
  new_message: MessageSquare,
  profile_viewed: Eye,
  interview_scheduled: CalendarClock,
  offer_received: Gift,
  welcome: PartyPopper,
  general: Info,
  job_pending_review: Briefcase,
  company_pending_review: Building2,
  new_user_registered: UserPlus,
};

export default function NotificationsPage() {
  const { isAuthenticated, user , hasHydrated } = useAuthStore();
  const router = useRouter();
  const qc = useQueryClient();

  const dashboardHref =
    user?.role === "employer" ? "/employer/dashboard" :
    user?.role === "admin" ? "/admin" :
    "/dashboard";

  useEffect(() => {
    if (!hasHydrated) return;
    if (!isAuthenticated) router.replace("/auth/login");
  }, [hasHydrated, isAuthenticated]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["notifications", "full"],
    queryFn: async () => {
      const { data } = await api.get("/notifications?limit=50");
      return data; // { success, notifications, total, unreadCount, page, totalPages }
    },
    enabled: hasHydrated && isAuthenticated,
  });

  const markOneRead = useMutation({
    mutationFn: (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markAllRead = useMutation({
    mutationFn: () => api.patch("/notifications/read-all"),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const notifications = data?.notifications ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  const handleClick = (n: any) => {
    if (!n.isRead) markOneRead.mutate(n._id);
    if (n.link) router.push(n.link);
  };

  if (!hasHydrated || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Loader2 size={32} className="animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Link href={dashboardHref} className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-brand-600 mb-6">
          <ArrowLeft size={14} />Back to dashboard
        </Link>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Bell size={22} className="text-brand-600" />Notifications
            </h1>
            <p className="text-gray-500 text-sm mt-1">Updates on your applications and account</p>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isPending}
              className="btn-secondary text-xs py-1.5 gap-1.5"
            >
              {markAllRead.isPending ? <Loader2 size={13} className="animate-spin" /> : <CheckCheck size={13} />}
              Mark all read
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="card h-16 animate-pulse bg-gray-100 dark:bg-gray-800" />
            ))}
          </div>
        ) : isError ? (
          <div className="card text-center py-12">
            <p className="text-gray-500 font-medium">Couldn't load your notifications</p>
            <p className="text-gray-400 text-sm mt-1">Please try refreshing the page</p>
          </div>
        ) : notifications.length === 0 ? (
          <div className="card text-center py-12">
            <Bell size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">No notifications yet</p>
            <p className="text-gray-400 text-sm mt-1">We'll let you know when something happens with your applications</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map((n: any) => {
              const Icon = TYPE_ICON[n.type] || Info;
              return (
                <button
                  key={n._id}
                  onClick={() => handleClick(n)}
                  className={`card w-full text-left flex items-start gap-3 transition-colors ${
                    n.isRead
                      ? "hover:border-gray-300 dark:hover:border-gray-700"
                      : "bg-brand-50/50 dark:bg-brand-900/10 border-brand-200 dark:border-brand-800 hover:border-brand-300"
                  }`}
                >
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    n.isRead ? "bg-gray-100 dark:bg-gray-800 text-gray-400" : "bg-brand-100 dark:bg-brand-900/30 text-brand-600"
                  }`}>
                    <Icon size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm ${n.isRead ? "font-medium" : "font-semibold"}`}>{n.title}</p>
                      {!n.isRead && <span className="w-2 h-2 rounded-full bg-brand-600 shrink-0 mt-1.5" />}
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{n.message}</p>
                    <p className="text-xs text-gray-400 mt-1.5">
                      {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}