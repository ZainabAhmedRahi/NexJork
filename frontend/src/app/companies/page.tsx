"use client";
import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Users, Briefcase, CheckCircle2, Search, X } from "lucide-react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import api from "@/lib/api";

// ── Sidebar filters ───────────────────────────────
const INDUSTRIES = [
  "Technology", "Finance", "Healthcare", "Education",
  "Retail", "Manufacturing", "Consulting", "Media", "Legal", "Other",
];
const SIZES = ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"];

const DEFAULT  = "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-brand-400 hover:text-brand-600";
const SELECTED = "bg-brand-600 text-white border-brand-600";

function FilterChip({ label, selected, onClick }: { label: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-all ${selected ? SELECTED : DEFAULT}`}>
      {label}
    </button>
  );
}

// ── Search bar (same style as jobs page) ─────────
const POPULAR = ["TechCognify", "Google", "Microsoft", "Amazon", "Meta", "Startup", "Remote-first"];
const ALL_COMPANIES = ["TechCognify", "Technology", "Finance", "Healthcare", "Consulting", "Media", "Education"];

function CompanySearchBar({ onSearch }: { onSearch: (q: string) => void }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const suggestions = query.length >= 2
    ? ALL_COMPANIES.filter(s => s.toLowerCase().includes(query.toLowerCase())).slice(0, 6)
    : [];

  const doSearch = (term: string) => {
    setQuery(term);
    setOpen(false);
    onSearch(term);
  };

  return (
    <div className="relative flex-1">
      <form onSubmit={e => { e.preventDefault(); doSearch(query); }} className="flex gap-2">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input
            value={query}
            onChange={e => { setQuery(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            placeholder="Search companies..."
            className="input pl-9 pr-8"
            autoComplete="off"
          />
          {query && (
            <button type="button" onClick={() => { setQuery(""); onSearch(""); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X size={14} />
            </button>
          )}
        </div>
        <button type="submit" className="btn-primary px-5 shrink-0">Search</button>
      </form>

      {/* Dropdown */}
      {open && (
        <div className="absolute top-full left-0 right-16 mt-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl z-50 overflow-hidden">
          {query.length >= 2 && suggestions.length > 0 ? (
            suggestions.map((s, i) => (
              <button key={i} type="button" onMouseDown={() => doSearch(s)}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-50 dark:hover:bg-gray-800">
                <Search size={14} className="text-gray-400 shrink-0" />
                <span className="text-sm text-gray-800 dark:text-gray-200">{s}</span>
              </button>
            ))
          ) : query.length < 2 ? (
            <>
              <div className="px-4 pt-3 pb-1">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Popular</p>
              </div>
              {POPULAR.map((p, i) => (
                <button key={i} type="button" onMouseDown={() => doSearch(p)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-50 dark:hover:bg-gray-800">
                  <Search size={14} className="text-brand-400 shrink-0" />
                  <span className="text-sm text-gray-700 dark:text-gray-300">{p}</span>
                </button>
              ))}
            </>
          ) : (
            <div className="px-4 py-3 text-sm text-gray-400">No suggestions — press Enter to search</div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────
export default function CompaniesPage() {
  const [search, setSearch]     = useState("");
  const [industry, setIndustry] = useState<string | undefined>();
  const [size, setSize]         = useState<string | undefined>();
  const [page, setPage]         = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["companies", search, industry, size, page],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search)   params.set("q", search);
      if (industry) params.set("industry", industry);
      if (size)     params.set("size", size);
      params.set("page", String(page));
      params.set("limit", "12");
      const { data } = await api.get(`/companies?${params}`);
      return data;
    },
  });

  const handleSearch = useCallback((q: string) => {
    setSearch(q);
    setPage(1);
  }, []);

  const toggleIndustry = (val: string) => {
    setIndustry(prev => prev === val ? undefined : val);
    setPage(1);
  };

  const toggleSize = (val: string) => {
    setSize(prev => prev === val ? undefined : val);
    setPage(1);
  };

  const hasActiveFilters = !!(industry || size);
  const companies = data?.data ?? [];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Navbar />

      {/* Search bar — same style as jobs page */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 py-6 px-4">
        <div className="max-w-6xl mx-auto">
          <CompanySearchBar onSearch={handleSearch} />
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 flex gap-6">

        {/* Sidebar — same layout as jobs page */}
        <aside className="w-64 flex-shrink-0 hidden md:block">
          <div className="space-y-6 sticky top-20">

            {/* Industry */}
            <div>
              <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2.5">
                Industry
              </h3>
              <div className="flex flex-wrap gap-2">
                {INDUSTRIES.map(ind => (
                  <FilterChip
                    key={ind}
                    label={ind}
                    selected={industry === ind}
                    onClick={() => toggleIndustry(ind)}
                  />
                ))}
              </div>
            </div>

            {/* Company size */}
            <div>
              <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2.5">
                Company size
              </h3>
              <div className="flex flex-wrap gap-2">
                {SIZES.map(s => (
                  <FilterChip
                    key={s}
                    label={`${s} employees`}
                    selected={size === s}
                    onClick={() => toggleSize(s)}
                  />
                ))}
              </div>
            </div>

            {/* Reset button — only when filter active */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => { setIndustry(undefined); setSize(undefined); setPage(1); }}
                className="w-full py-1.5 text-xs font-medium text-red-500 hover:text-red-600 border border-red-200 dark:border-red-900 hover:border-red-300 rounded-lg transition-colors">
                Reset all filters
              </button>
            )}
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {isLoading
                ? "Loading..."
                : `${data?.pagination?.total ?? 0} companies found`}
            </p>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="card h-36 animate-pulse bg-gray-100 dark:bg-gray-800" />
              ))}
            </div>
          ) : companies.length === 0 ? (
            <div className="card text-center py-16">
              <p className="text-gray-400 text-lg mb-2">No companies found</p>
              <p className="text-gray-500 text-sm">Try adjusting your search or filters</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {companies.map((company: any) => (
                <Link
                  key={company._id}
                  href={`/companies/${company.slug}`}
                  className="card hover:border-brand-300 dark:hover:border-brand-700 hover:shadow-md transition-all group block">

                  <div className="flex items-center gap-3 mb-3">
                    {company.logo ? (
                      <img
                        src={company.logo}
                        alt={company.name}
                        className="w-12 h-12 rounded-xl object-cover border border-gray-100 dark:border-gray-800 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center text-brand-600 font-bold text-xl shrink-0">
                        {company.name[0]}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-semibold text-sm truncate group-hover:text-brand-600 transition-colors">
                          {company.name}
                        </h3>
                        {company.isVerified && (
                          <CheckCircle2 size={13} className="text-sky-500 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-gray-400 truncate">{company.industry}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-gray-500 flex-wrap">
                    {company.location?.city && (
                      <span className="flex items-center gap-1">
                        <MapPin size={11} />{company.location.city}
                        {company.location.country ? `, ${company.location.country}` : ""}
                      </span>
                    )}
                    {company.size && (
                      <span className="flex items-center gap-1">
                        <Users size={11} />{company.size} employees
                      </span>
                    )}
                    <span className="flex items-center gap-1 ml-auto text-brand-600 font-medium">
                      <Briefcase size={11} />{company.totalJobs} open jobs
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Pagination */}
          {data?.pagination && data.pagination.totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="btn-secondary disabled:opacity-40">
                Previous
              </button>
              <span className="flex items-center text-sm text-gray-600 px-3">
                Page {page} of {data.pagination.totalPages}
              </span>
              <button
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage(p => p + 1)}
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