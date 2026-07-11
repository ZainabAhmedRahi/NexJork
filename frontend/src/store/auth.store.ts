import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "@/lib/api";

export interface User {
  _id: string;
  name: string;
  email: string;
  role: "jobseeker" | "employer" | "admin";
  avatar?: string;
  headline?: string;
  isVerified: boolean;
  savedJobs?: string[];
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  setToken: (token: string, user: User) => void;
  fetchMe: () => Promise<void>;
  updateSavedJobs: (jobId: string, saved: boolean) => void;
}

interface RegisterData {
  name: string;
  email: string;
  password: string;
  role: "jobseeker" | "employer";
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,
      isAuthenticated: false,
      hasHydrated: false,
      setHasHydrated: (value) => set({ hasHydrated: value }),

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const { data } = await api.post("/auth/login", { email, password });
          set({ user: data.user, token: data.token, isAuthenticated: true, isLoading: false });
          if (typeof window !== "undefined") localStorage.setItem("nexjork_token", data.token);
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      register: async (formData) => {
        set({ isLoading: true });
        try {
          const { data } = await api.post("/auth/register", formData);
          set({ user: data.user, token: data.token, isAuthenticated: true, isLoading: false });
          if (typeof window !== "undefined") localStorage.setItem("nexjork_token", data.token);
        } catch (error) {
          set({ isLoading: false });
          throw error;
        }
      },

      logout: () => {
        set({ user: null, token: null, isAuthenticated: false });
        if (typeof window !== "undefined") {
          localStorage.removeItem("nexjork_token");
          localStorage.removeItem("nexjork_user");
        }
      },

      setToken: (token, user) => {
        set({ token, user, isAuthenticated: true });
        if (typeof window !== "undefined") localStorage.setItem("nexjork_token", token);
      },

      fetchMe: async () => {
        try {
          const { data } = await api.get("/auth/me");
          set({ user: data.user, isAuthenticated: true });
        } catch {
          get().logout();
        }
      },

      updateSavedJobs: (jobId, saved) => {
        const current = get().user;
        if (!current) return;
        const existing = current.savedJobs ?? [];
        const nextSavedJobs = saved
          ? existing.includes(jobId) ? existing : [...existing, jobId]
          : existing.filter((id) => id !== jobId);
        set({ user: { ...current, savedJobs: nextSavedJobs } });
      },
    }),
    {
      name: "nexjork_auth",
      partialize: (state) => ({ token: state.token, user: state.user, isAuthenticated: state.isAuthenticated }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);