"use client";
import { useState } from "react";
import { Sparkles, Loader2, CheckCircle2, AlertCircle, Lightbulb, Tags } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import api from "@/lib/api";

interface ResumeFeedback {
  overallScore: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  suggestions: string[];
  missingKeywords: string[];
}

function scoreColor(score: number) {
  if (score >= 75) return "text-green-600 dark:text-green-400";
  if (score >= 50) return "text-amber-600 dark:text-amber-400";
  return "text-red-500 dark:text-red-400";
}

export default function AIResumeFeedback({ hasResume }: { hasResume: boolean }) {
  const [feedback, setFeedback] = useState<ResumeFeedback | null>(null);

  const feedbackMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post("/ai/resume-feedback", {}, { timeout: 45000 });
      return data.data as ResumeFeedback;
    },
    onSuccess: (data) => setFeedback(data),
  });

  if (!hasResume) {
    return (
      <div className="card mb-5">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-gray-300 dark:text-gray-600" />
          <div>
            <h3 className="font-medium text-sm text-gray-400">AI resume feedback</h3>
            <p className="text-xs text-gray-400 mt-0.5">Upload a resume above to unlock this</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card mb-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-brand-500" />
          <div>
            <h3 className="font-medium text-sm">AI resume feedback</h3>
            <p className="text-xs text-gray-400 mt-0.5">Get an honest review of your resume</p>
          </div>
        </div>
        <button
          onClick={() => feedbackMutation.mutate()}
          disabled={feedbackMutation.isPending}
          className="btn-secondary text-xs py-1.5 gap-1.5"
        >
          {feedbackMutation.isPending ? (
            <><Loader2 size={13} className="animate-spin" />Reviewing...</>
          ) : (
            <>{feedback ? "Re-run review" : "Review my resume"}</>
          )}
        </button>
      </div>

      {feedbackMutation.isError && (
        <p className="text-xs text-red-500 mt-3 flex items-start gap-1.5">
          <AlertCircle size={13} className="mt-0.5 shrink-0" />
          {(feedbackMutation.error as any)?.response?.data?.message || "Something went wrong. Try again."}
        </p>
      )}

      {feedback && (
        <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 space-y-4">
          <div className="flex items-center gap-3">
            <span className={`text-2xl font-bold ${scoreColor(feedback.overallScore)}`}>{feedback.overallScore}/100</span>
            <p className="text-xs text-gray-500 dark:text-gray-400">{feedback.summary}</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {feedback.strengths?.length > 0 && (
              <div>
                <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5 flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-green-500" />Strengths
                </p>
                <ul className="space-y-1">
                  {feedback.strengths.map((s, i) => <li key={i} className="text-xs text-gray-500 dark:text-gray-400">• {s}</li>)}
                </ul>
              </div>
            )}
            {feedback.weaknesses?.length > 0 && (
              <div>
                <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5 flex items-center gap-1.5">
                  <AlertCircle size={13} className="text-amber-500" />Weaknesses
                </p>
                <ul className="space-y-1">
                  {feedback.weaknesses.map((s, i) => <li key={i} className="text-xs text-gray-500 dark:text-gray-400">• {s}</li>)}
                </ul>
              </div>
            )}
          </div>

          {feedback.suggestions?.length > 0 && (
            <div>
              <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5 flex items-center gap-1.5">
                <Lightbulb size={13} className="text-brand-500" />Suggestions
              </p>
              <ul className="space-y-1">
                {feedback.suggestions.map((s, i) => <li key={i} className="text-xs text-gray-500 dark:text-gray-400">• {s}</li>)}
              </ul>
            </div>
          )}

          {feedback.missingKeywords?.length > 0 && (
            <div>
              <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5 flex items-center gap-1.5">
                <Tags size={13} className="text-gray-400" />Consider adding
              </p>
              <div className="flex flex-wrap gap-1.5">
                {feedback.missingKeywords.map((k, i) => (
                  <span key={i} className="badge bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">{k}</span>
                ))}
              </div>
            </div>
          )}

          <p className="text-[10px] text-gray-400 pt-1">AI-generated — use as a guide, not a guarantee.</p>
        </div>
      )}
    </div>
  );
}