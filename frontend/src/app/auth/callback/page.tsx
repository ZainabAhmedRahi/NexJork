"use client";
import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuthStore } from "@/store/auth.store";

function AuthCallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setToken, fetchMe } = useAuthStore();

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) { router.replace("/auth/login?error=oauth_failed"); return; }

    (async () => {
      try {
        localStorage.setItem("nexjork_token", token);
        await fetchMe();
        const user = useAuthStore.getState().user;
        if (user?.role === "employer") router.replace("/employer/dashboard");
        else if (user?.role === "admin") router.replace("/admin");
        else router.replace("/dashboard");
      } catch {
        router.replace("/auth/login?error=oauth_failed");
      }
    })();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
      <div className="text-center">
        <Loader2 size={36} className="animate-spin text-brand-600 mx-auto mb-4" />
        <p className="text-gray-600 dark:text-gray-400 text-sm">Signing you in with Google...</p>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={null}>
      <AuthCallbackHandler />
    </Suspense>
  );
}

