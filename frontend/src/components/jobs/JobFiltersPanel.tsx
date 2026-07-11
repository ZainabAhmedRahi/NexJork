"use client";
import type { JobFilters } from "@/types";

const JOB_TYPES = ["full-time", "part-time", "contract", "freelance", "internship"];
const WORK_MODES = ["remote", "hybrid", "onsite"];
const EXP_LEVELS = ["entry", "mid", "senior", "lead", "executive"];
const CATEGORIES = [
  "Engineering", "Design", "Marketing", "Finance",
  "Healthcare", "Education", "Sales", "Operations",
  "HR", "Legal", "Product", "Data",
];

const WORK_MODE_SELECTED: Record<string, string> = {
  remote:  "bg-green-500  text-white border-green-500",
  hybrid:  "bg-yellow-500 text-white border-yellow-500",
  onsite:  "bg-sky-500   text-white border-sky-500",
};

const DEFAULT  = "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-brand-400 hover:text-brand-600";
const SELECTED = "bg-brand-600 text-white border-brand-600";

interface Props {
  filters: JobFilters;
  onChange: (f: Partial<JobFilters>) => void;
}

function FilterChip({
  label,
  selected,
  selectedClass,
  onClick,
}: {
  label: string;
  selected: boolean;
  selectedClass?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full border text-xs font-medium capitalize transition-all ${
        selected ? (selectedClass || SELECTED) : DEFAULT
      }`}>
      {label}
    </button>
  );
}

export default function JobFiltersPanel({ filters, onChange }: Props) {
  const toggle = (key: keyof JobFilters, value: string) => {
    onChange({ [key]: filters[key] === value ? undefined : value });
  };

  const hasActiveFilters = !!(
    filters.workMode || filters.type || filters.experienceLevel ||
    filters.category || filters.minSalary || filters.maxSalary
  );

  return (
    <div className="space-y-5 sticky top-20">

      {/* Work mode */}
      <div>
        <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2.5">
          Work mode
        </h3>
        <div className="flex flex-wrap gap-2">
          {WORK_MODES.map(mode => (
            <FilterChip
              key={mode}
              label={mode}
              selected={filters.workMode === mode}
              selectedClass={WORK_MODE_SELECTED[mode]}
              onClick={() => toggle("workMode", mode)}
            />
          ))}
        </div>
      </div>

      {/* Job type */}
      <div>
        <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2.5">
          Job type
        </h3>
        <div className="flex flex-wrap gap-2">
          {JOB_TYPES.map(type => (
            <FilterChip
              key={type}
              label={type}
              selected={filters.type === type}
              onClick={() => toggle("type", type)}
            />
          ))}
        </div>
      </div>

      {/* Experience level */}
      <div>
        <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2.5">
          Experience
        </h3>
        <div className="flex flex-wrap gap-2">
          {EXP_LEVELS.map(level => (
            <FilterChip
              key={level}
              label={level}
              selected={filters.experienceLevel === level}
              onClick={() => toggle("experienceLevel", level)}
            />
          ))}
        </div>
      </div>

      {/* Category */}
      <div>
        <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2.5">
          Category
        </h3>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map(cat => (
            <FilterChip
              key={cat}
              label={cat}
              selected={filters.category === cat}
              onClick={() => toggle("category", cat)}
            />
          ))}
        </div>
      </div>

      {/* Salary range */}
      <div>
        <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2.5">
          Salary (USD/year)
        </h3>
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Min"
            value={filters.minSalary || ""}
            onChange={e => onChange({ minSalary: e.target.value ? Number(e.target.value) : undefined })}
            className="w-full text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <input
            type="number"
            placeholder="Max"
            value={filters.maxSalary || ""}
            onChange={e => onChange({ maxSalary: e.target.value ? Number(e.target.value) : undefined })}
            className="w-full text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-2.5 py-1.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>

      {/* Reset all — only visible when a filter is active */}
      {hasActiveFilters && (
        <button
          type="button"
          onClick={() => onChange({
            workMode: undefined,
            type: undefined,
            experienceLevel: undefined,
            category: undefined,
            minSalary: undefined,
            maxSalary: undefined,
          })}
          className="w-full py-1.5 text-xs font-medium text-red-500 hover:text-red-600 border border-red-200 dark:border-red-900 hover:border-red-300 rounded-lg transition-colors">
          Reset all filters
        </button>
      )}
    </div>
  );
}