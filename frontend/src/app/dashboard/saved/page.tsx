"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bookmark, Loader2, ArrowLeft } from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import { useSavedJobs } from "@/hooks";
import Navbar from "@/components/layout/Navbar";
import JobCard from "@/components/jobs/JobCard";

export default function SavedJobsPage() {
  const { isAuthenticated } = useAuthStore();
  const router = useRouter();
  const { data: jobs, isLoading, isError } = useSavedJobs();

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/auth/login");
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Loader2 size={32} className="animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-brand-600 mb-6">
          <ArrowLeft size={14} />Back to dashboard
        </Link>

        <div className="mb-8">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Bookmark size={22} className="text-brand-600" />Saved jobs
          </h1>
          <p className="text-gray-500 text-sm mt-1">Jobs you've bookmarked to review later</p>
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card h-32 animate-pulse bg-gray-100 dark:bg-gray-800" />
            ))}
          </div>
        ) : isError ? (
          <div className="card text-center py-12">
            <p className="text-gray-500 font-medium">Couldn't load your saved jobs</p>
            <p className="text-gray-400 text-sm mt-1">Please try refreshing the page</p>
          </div>
        ) : !jobs || jobs.length === 0 ? (
          <div className="card text-center py-12">
            <Bookmark size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">No saved jobs yet</p>
            <p className="text-gray-400 text-sm mt-1 mb-4">Tap the bookmark icon on any job to save it here</p>
            <Link href="/jobs" className="btn-primary text-sm">Browse jobs</Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {jobs.map((job) => (
              <JobCard key={job._id} job={job} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}