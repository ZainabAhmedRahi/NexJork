"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { useAuthStore } from "@/store/auth.store";
import api from "@/lib/api";

export default function JobApplyButton({ jobId, jobSlug }: { jobId: string; jobSlug: string }) {
  const { isAuthenticated, user } = useAuthStore();
  const router = useRouter();
  const [applied, setApplied] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");

  const applyMutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      if (coverLetter) formData.append("coverLetter", coverLetter);
      return api.post(`/applications/job/${jobId}`, formData);
    },
    onSuccess: () => {
      setApplied(true);
      setShowForm(false);
      toast.success("Application submitted!");
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || "Failed to apply");
    },
  });

  if (!isAuthenticated) {
    return (
      <button onClick={() => router.push(`/auth/login?redirect=/jobs/${jobSlug}`)} className="btn-primary w-full justify-center py-2.5">
        Sign in to apply
      </button>
    );
  }

  if (user?.role === "employer") {
    return <p className="text-sm text-center text-gray-400">Employers can't apply to jobs</p>;
  }

  if (applied) {
    return (
      <div className="flex items-center justify-center gap-2 py-2.5 text-green-600 font-medium text-sm">
        <CheckCircle2 size={18} />Application submitted!
      </div>
    );
  }

  return (
    <div>
      {showForm ? (
        <div className="space-y-3">
          <textarea value={coverLetter} onChange={e => setCoverLetter(e.target.value)}
            placeholder="Write a brief cover letter (optional)..."
            rows={4} className="input resize-none text-sm" />
          <div className="flex gap-2">
            <button onClick={() => applyMutation.mutate()} disabled={applyMutation.isPending}
              className="btn-primary flex-1 justify-center py-2">
              {applyMutation.isPending ? <><Loader2 size={14} className="animate-spin" />Submitting...</> : "Submit application"}
            </button>
            <button onClick={() => setShowForm(false)} className="btn-secondary px-3">Cancel</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setShowForm(true)} className="btn-primary w-full justify-center py-2.5 text-base font-semibold">
          Apply now
        </button>
      )}
    </div>
  );
}
