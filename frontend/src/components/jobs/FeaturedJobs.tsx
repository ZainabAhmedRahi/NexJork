"use client";
import { useFeaturedJobs } from "@/hooks";
import JobCard from "./JobCard";

export default function FeaturedJobs() {
  const { data: jobs, isLoading } = useFeaturedJobs();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="card h-36 animate-pulse bg-gray-100 dark:bg-gray-800" />
        ))}
      </div>
    );
  }

  if (!jobs?.length) {
    return <p className="text-gray-400 text-center py-10">No featured jobs at the moment.</p>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {jobs.map(job => <JobCard key={job._id} job={job} />)}
    </div>
  );
}
