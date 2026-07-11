"use client";
import { useState, useCallback } from "react";
import Navbar from "@/components/layout/Navbar";
import JobCard from "@/components/jobs/JobCard";
import JobFiltersPanel from "@/components/jobs/JobFiltersPanel";
import SearchBar from "@/components/ui/SearchBar";
import { useJobs } from "@/hooks";
import type { JobFilters } from "@/types";

export default function JobsPage() {
  const [filters, setFilters] = useState<JobFilters>({ page: 1, limit: 20 });

  const { data, isLoading } = useJobs(filters);

  const handleSearch = useCallback((q: string) => {
    setFilters(f => ({ ...f, q: q || undefined, page: 1 }));
  }, []);

  const handleFilterChange = useCallback((newFilters: Partial<JobFilters>) => {
    setFilters(f => ({ ...f, ...newFilters, page: 1 }));
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Navbar />

      {/* Search bar */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 py-6 px-4">
        <div className="max-w-6xl mx-auto">
          <SearchBar
            defaultValue={filters.q || ""}
            onSearch={handleSearch}
            placeholder="Search jobs, skills, companies..."
          />
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 flex gap-6">

        {/* Sidebar filters — always visible */}
        <aside className="w-64 flex-shrink-0 hidden md:block">
          <JobFiltersPanel filters={filters} onChange={handleFilterChange} />
        </aside>

        {/* Job list */}
        <main className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {isLoading
                ? "Searching..."
                : `${data?.pagination?.total?.toLocaleString() ?? 0} jobs found`}
            </p>
            <select
              value={filters.sort || "-createdAt"}
              onChange={e => handleFilterChange({ sort: e.target.value })}
              className="input w-auto text-sm py-1.5">
              <option value="-createdAt">Newest first</option>
              <option value="-views">Most viewed</option>
              <option value="-salary">Highest salary</option>
            </select>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="card h-32 animate-pulse bg-gray-100 dark:bg-gray-800" />
              ))}
            </div>
          ) : data?.data?.length === 0 ? (
            <div className="card text-center py-16">
              <p className="text-gray-400 text-lg mb-2">No jobs found</p>
              <p className="text-gray-500 text-sm">
                Try adjusting your filters or search terms
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {data?.data?.map((job) => <JobCard key={job._id} job={job} />)}
            </div>
          )}

          {/* Pagination */}
          {data?.pagination && data.pagination.totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              <button
                disabled={filters.page === 1}
                onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) - 1 }))}
                className="btn-secondary disabled:opacity-40">
                Previous
              </button>
              <span className="flex items-center text-sm text-gray-600 px-3">
                Page {filters.page} of {data.pagination.totalPages}
              </span>
              <button
                disabled={!data.pagination.hasMore}
                onClick={() => setFilters(f => ({ ...f, page: (f.page || 1) + 1 }))}
                className="btn-secondary disabled:opacity-40">
                Next
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}