"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, Clock, Briefcase, DollarSign, Bookmark, Zap, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/store/auth.store";
import { useSaveJob } from "@/hooks";
import type { Job } from "@/types";

const WORK_MODE_COLORS: Record<string, string> = {
  remote: "bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400",
  hybrid: "bg-yellow-50 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400",
  onsite: "bg-sky-50 text-sky-700 dark:bg-sky-900/20 dark:text-sky-400",
};

export default function JobCard({ job }: { job: Job }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { isAuthenticated, user } = useAuthStore();
  const saveJob = useSaveJob();
  const isSaved = !!user?.savedJobs?.includes(job._id);

  const salary = job.salary?.disclosed && (job.salary.min || job.salary.max)
    ? `$${(job.salary.min || 0).toLocaleString()}${job.salary.max ? `–$${job.salary.max.toLocaleString()}` : "+"}`
    : null;

  const handleSaveClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      toast.info("Sign in to save jobs");
      router.push("/auth/login");
      return;
    }

    saveJob.mutate(job._id, {
      onSuccess: (res) => {
        useAuthStore.getState().updateSavedJobs(job._id, res.data.saved);
        toast.success(res.data.saved ? "Job saved" : "Removed from saved jobs");
        qc.invalidateQueries({ queryKey: ["saved-jobs"] });
      },
      onError: () => toast.error("Couldn't update saved jobs. Try again."),
    });
  };

  return (
    <Link href={`/jobs/${job.slug}`}
      className="card hover:border-brand-300 dark:hover:border-brand-700 hover:shadow-md transition-all block group relative">
      <button
        type="button"
        onClick={handleSaveClick}
        disabled={saveJob.isPending}
        aria-label={isSaved ? "Remove from saved jobs" : "Save job"}
        title={isSaved ? "Remove from saved jobs" : "Save job"}
        className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-300 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-colors disabled:opacity-50 z-10">
        {saveJob.isPending ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Bookmark size={16} className={isSaved ? "fill-brand-600 text-brand-600" : ""} />
        )}
      </button>

      <div className="flex items-start gap-4">
        {job.company?.logo ? (
          <img src={job.company.logo} alt={job.company.name} className="w-12 h-12 rounded-lg object-cover border border-gray-100 dark:border-gray-800 shrink-0" />
        ) : (
          <div className="w-12 h-12 rounded-lg bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center text-brand-600 font-bold text-lg shrink-0">
            {job.company?.name?.[0] || "?"}
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 pr-8">
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 group-hover:text-brand-600 transition-colors truncate">{job.title}</h3>
              <p className="text-sm text-gray-500 mt-0.5">{job.company?.name}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {job.isUrgent && (
                <span className="badge bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 gap-0.5">
                  <Zap size={10} />Urgent
                </span>
              )}
              {job.isFeatured && (
                <span className="badge bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400">Featured</span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-2.5">
            <span className={`badge ${WORK_MODE_COLORS[job.workMode]}`}>{job.workMode}</span>
            <span className="badge bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400">{job.type}</span>
            {job.location?.city && (
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <MapPin size={11} />{job.location.city}{job.location.country ? `, ${job.location.country}` : ""}
              </span>
            )}
            {salary && (
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <DollarSign size={11} />{salary}
              </span>
            )}
          </div>

          {job.skills?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {job.skills.slice(0, 4).map(skill => (
                <span key={skill} className="badge bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400 text-[11px]">{skill}</span>
              ))}
              {job.skills.length > 4 && <span className="text-xs text-gray-400">+{job.skills.length - 4}</span>}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-400">
        <span>{formatDistanceToNow(new Date(job.createdAt), { addSuffix: true })}</span>
        <span>{job.applicationCount} applicants</span>
      </div>
    </Link>
  );
}