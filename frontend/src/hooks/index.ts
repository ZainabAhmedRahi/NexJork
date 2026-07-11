import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { toast } from "sonner";
import api from "@/lib/api";
import { useAuthStore } from "@/store/auth.store";
import type { JobFilters, PaginatedResponse, Job } from "@/types";

// ─── Jobs ─────────────────────────────────────────
export function useJobs(filters: JobFilters = {}) {
  return useQuery({
    queryKey: ["jobs", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => { if (v !== undefined && v !== "") params.set(k, String(v)); });
      const { data } = await api.get<PaginatedResponse<Job>>(`/jobs?${params}`);
      return data;
    },
    staleTime: 2 * 60 * 1000,
  });
}

export function useJob(slug: string) {
  return useQuery({
    queryKey: ["job", slug],
    queryFn: async () => {
      const { data } = await api.get(`/jobs/${slug}`);
      return data.data as Job;
    },
    enabled: !!slug,
  });
}

export function useFeaturedJobs() {
  return useQuery({
    queryKey: ["jobs", "featured"],
    queryFn: async () => {
      const { data } = await api.get("/jobs/featured");
      return data.data as Job[];
    },
    staleTime: 10 * 60 * 1000,
  });
}

export function useSaveJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (jobId: string) => api.patch(`/jobs/${jobId}/save`),
    onSuccess: (res, jobId) => {
      // The auth store (not react-query) is the source of truth for
      // "is this job saved", so update it directly using the server's
      // confirmed `saved` state rather than guessing from prior UI state.
      useAuthStore.getState().updateSavedJobs(jobId, res.data.saved);
      qc.invalidateQueries({ queryKey: ["saved-jobs"] });
    },
  });
}

export function useSavedJobs() {
  return useQuery({
    queryKey: ["saved-jobs"],
    queryFn: async () => {
      const { data } = await api.get("/users/saved-jobs");
      return data.data as Job[];
    },
  });
}

// ─── Applications ─────────────────────────────────
export function useMyApplications(page = 1) {
  return useQuery({
    queryKey: ["my-applications", page],
    queryFn: async () => {
      const { data } = await api.get(`/applications/my?page=${page}&limit=10`);
      return data;
    },
  });
}

export function useJobApplicants(jobId: string, page = 1) {
  return useQuery({
    queryKey: ["applicants", jobId, page],
    queryFn: async () => {
      const { data } = await api.get(`/applications/job/${jobId}?page=${page}`);
      return data;
    },
    enabled: !!jobId,
  });
}

// ─── Notifications ────────────────────────────────
export function useNotifications() {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const { data } = await api.get("/notifications?limit=20");
      return data;
    },
    refetchInterval: 60 * 1000,
  });
}

// ─── Socket.io ────────────────────────────────────
export function useSocket() {
  const socketRef = useRef<Socket | null>(null);
  const { token, isAuthenticated } = useAuthStore();
  const qc = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated || !token) return;

    socketRef.current = io(process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000", {
      auth: { token },
      transports: ["websocket"],
    });

    const socket = socketRef.current;

    socket.on("notification:new", (notification) => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
      toast(notification.title, { description: notification.message });
    });

    socket.on("application:status", ({ jobTitle, status }) => {
      toast.info(`Application update: ${jobTitle}`, { description: `Status changed to ${status.replace("_", " ")}` });
      qc.invalidateQueries({ queryKey: ["my-applications"] });
    });

    socket.on("new:application", ({ jobTitle, applicantName }) => {
      toast.success("New application!", { description: `${applicantName} applied for ${jobTitle}` });
      qc.invalidateQueries({ queryKey: ["applicants"] });
    });

    return () => { socket.disconnect(); };
  }, [isAuthenticated, token]);

  return socketRef.current;
}
