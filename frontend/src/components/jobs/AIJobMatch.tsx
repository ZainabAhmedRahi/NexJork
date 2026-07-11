"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Loader2, TrendingUp, CheckCircle2, AlertCircle, Lightbulb } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { useAuthStore } from "@/store/auth.store";
import api from "@/lib/api";

interface MatchInsights {
  matchScore: number;
  verdict: string;
  strengths: string[];
  gaps: string[];
  suggestions: string[];
}

function scoreColor(score: number) {
  if (score >= 75) return "text-green-600 dark:text-green-400";
  if (score >= 50) return "text-amber-600 dark:text-amber-400";
  return "text-red-500 dark:text-red-400";
}

function scoreRing(score: number) {
  if (score >= 75) return "stroke-green-500";
  if (score >= 50) return "stroke-amber-500";
  return "stroke-red-500";
}

export default function AIJobMatch({ jobId }: { jobId: string }) {
  const { isAuthenticated, user } = useAuthStore();
  const router = useRouter();
  const [insights, setInsights] = useState<MatchInsights | null>(null);

  const matchMutation = useMutation({
    mutationFn: async () => {
      // AI calls can take longer than the default 15s axios timeout.
      const { data } = await api.post(`/ai/job-match/${jobId}`, {}, { timeout: 45000 });
      return data.data as MatchInsights;
    },
    onSuccess: (data) => setInsights(data),
  });

  if (!isAuthenticated) return null;
  if (user?.role !== "jobseeker") return null;

  const circumference = 2 * Math.PI * 26;

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-1">
        <Sparkles size={16} className="text-brand-500" />
        <h3 className="font-semibold text-sm">AI match score</h3>
      </div>

      {!insights && (
        <>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
            See how well your resume fits this role, with AI-generated feedback.
          </p>
          <button
            onClick={() => matchMutation.mutate()}
            disabled={matchMutation.isPending}
            className="btn-secondary w-full justify-center py-2 text-sm"
          >
            {matchMutation.isPending ? (
              <><Loader2 size={14} className="animate-spin" />Analyzing your resume...</>
            ) : (
              <>Check my match</>
            )}
          </button>
          {matchMutation.isError && (
            <p className="text-xs text-red-500 mt-2 flex items-start gap-1.5">
              <AlertCircle size={13} className="mt-0.5 shrink-0" />
              {(matchMutation.error as any)?.response?.data?.message || "Something went wrong. Try again."}
            </p>
          )}
        </>
      )}

      {insights && (
        <div className="space-y-4 mt-2">
          <div className="flex items-center gap-4">
            <svg width="64" height="64" viewBox="0 0 64 64" className="shrink-0 -rotate-90">
              <circle cx="32" cy="32" r="26" fill="none" strokeWidth="6" className="stroke-gray-100 dark:stroke-gray-800" />
              <circle
                cx="32" cy="32" r="26" fill="none" strokeWidth="6" strokeLinecap="round"
                className={scoreRing(insights.matchScore)}
                strokeDasharray={circumference}
                strokeDashoffset={circumference - (insights.matchScore / 100) * circumference}
              />
            </svg>
            <div>
              <div className={`text-2xl font-bold ${scoreColor(insights.matchScore)}`}>{insights.matchScore}%</div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{insights.verdict}</p>
            </div>
          </div>

          {insights.strengths?.length > 0 && (
            <div>
              <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5 flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-green-500" />Strengths
              </p>
              <ul className="space-y-1">
                {insights.strengths.map((s, i) => (
                  <li key={i} className="text-xs text-gray-500 dark:text-gray-400 pl-4.5">• {s}</li>
                ))}
              </ul>
            </div>
          )}

          {insights.gaps?.length > 0 && (
            <div>
              <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5 flex items-center gap-1.5">
                <AlertCircle size={13} className="text-amber-500" />Gaps
              </p>
              <ul className="space-y-1">
                {insights.gaps.map((s, i) => (
                  <li key={i} className="text-xs text-gray-500 dark:text-gray-400 pl-4.5">• {s}</li>
                ))}
              </ul>
            </div>
          )}

          {insights.suggestions?.length > 0 && (
            <div>
              <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5 flex items-center gap-1.5">
                <Lightbulb size={13} className="text-brand-500" />Suggestions
              </p>
              <ul className="space-y-1">
                {insights.suggestions.map((s, i) => (
                  <li key={i} className="text-xs text-gray-500 dark:text-gray-400 pl-4.5">• {s}</li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-[10px] text-gray-400 pt-1 border-t border-gray-100 dark:border-gray-800">
            AI-generated — use as a guide, not a guarantee.
          </p>
        </div>
      )}
    </div>
  );
}
