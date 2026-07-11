"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import { Search, X, Clock, TrendingUp } from "lucide-react";
import { useRouter } from "next/navigation";

// ── Popular searches shown when input is focused but empty ──
const POPULAR_SEARCHES = [
  "React Developer",
  "Full Stack Engineer",
  "UI/UX Designer",
  "Data Scientist",
  "Product Manager",
  "DevOps Engineer",
  "Python Developer",
  "Node.js Developer",
  "Mobile Developer",
  "Machine Learning",
];

// ── All searchable terms ──────────────────────────────────
const ALL_SUGGESTIONS = [
  // Job titles
  "React Developer", "React Native Developer", "React Engineer",
  "Full Stack Developer", "Full Stack Engineer",
  "Frontend Developer", "Frontend Engineer",
  "Backend Developer", "Backend Engineer",
  "Node.js Developer", "Node.js Engineer",
  "Python Developer", "Python Engineer",
  "Django Developer", "Flask Developer",
  "Java Developer", "Java Engineer",
  "Laravel Developer", "PHP Developer",
  "iOS Developer", "Android Developer",
  "Mobile Developer", "Flutter Developer",
  "UI/UX Designer", "Graphic Designer", "Product Designer",
  "Data Scientist", "Data Analyst", "Data Engineer",
  "Machine Learning Engineer", "AI Engineer",
  "DevOps Engineer", "Cloud Engineer",
  "Cybersecurity Engineer", "Security Analyst",
  "Product Manager", "Project Manager",
  "Software Engineer", "Software Developer",
  "QA Engineer", "Test Engineer",
  "Blockchain Developer", "Smart Contract Developer",
  "Game Developer", "Unity Developer",
  "Embedded Systems Engineer", "Firmware Engineer",
  "Business Analyst", "System Analyst",
  "WordPress Developer", "Shopify Developer",
  "SEO Specialist", "Digital Marketing",
  "Content Writer", "Copywriter",
  "HR Manager", "Recruiter",
  "Accountant", "Finance Manager",
  "Sales Manager", "Business Development",
  "Customer Support", "Technical Support",
  // Skills
  "React", "Vue.js", "Angular", "Next.js", "Svelte",
  "Node.js", "Express", "Django", "Laravel", "Spring Boot",
  "TypeScript", "JavaScript", "Python", "Java", "PHP",
  "MongoDB", "PostgreSQL", "MySQL", "Redis", "Firebase",
  "AWS", "Azure", "Google Cloud", "Docker", "Kubernetes",
  "GraphQL", "REST API", "Microservices",
  "React Native", "Flutter", "Swift", "Kotlin",
  "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch",
  "Figma", "Adobe XD", "Photoshop", "Illustrator",
  // Locations
  "Remote", "Karachi", "Lahore", "Islamabad",
  // Work types
  "Internship", "Part-time", "Contract", "Freelance",
];

const HISTORY_KEY = "nexjork_search_history";

function getHistory(): string[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch { return []; }
}

function saveToHistory(term: string) {
  try {
    const history = getHistory().filter(h => h !== term);
    localStorage.setItem(HISTORY_KEY, JSON.stringify([term, ...history].slice(0, 8)));
  } catch { }
}

function removeFromHistory(term: string) {
  try {
    const history = getHistory().filter(h => h !== term);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch { }
}

export default function SearchBar({
  defaultValue = "",
  onSearch,
  placeholder = "Search jobs, skills, companies...",
}: {
  defaultValue?: string;
  onSearch?: (q: string) => void;
  placeholder?: string;
}) {
  const [query, setQuery] = useState(defaultValue);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Load history on mount
  useEffect(() => {
    setHistory(getHistory());
  }, []);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Filter suggestions as user types
  useEffect(() => {
    if (!query.trim()) {
      setSuggestions([]);
      return;
    }
    const q = query.toLowerCase();
    const matched = ALL_SUGGESTIONS.filter(s =>
      s.toLowerCase().startsWith(q) || s.toLowerCase().includes(q)
    );
    // Sort: starts-with first, then contains
    const startsWith = matched.filter(s => s.toLowerCase().startsWith(q));
    const contains = matched.filter(s => !s.toLowerCase().startsWith(q));
    setSuggestions([...startsWith, ...contains].slice(0, 8));
    setHighlighted(-1);
  }, [query]);

  const doSearch = useCallback((term: string) => {
    if (!term.trim() || term.trim().length < 2) return;
    saveToHistory(term.trim());
    setHistory(getHistory());
    setOpen(false);
    setHighlighted(-1);
    if (onSearch) {
      onSearch(term.trim());
    } else {
      router.push(`/jobs?q=${encodeURIComponent(term.trim())}`);
    }
  }, [onSearch, router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    doSearch(query);
  };

  const handleSelect = (term: string) => {
    setQuery(term);
    doSearch(term);
  };

  const handleClear = () => {
    setQuery("");
    setSuggestions([]);
    setHighlighted(-1);
    inputRef.current?.focus();
    if (onSearch) onSearch("");
  };

  const handleRemoveHistory = (e: React.MouseEvent, term: string) => {
    e.stopPropagation();
    removeFromHistory(term);
    setHistory(getHistory());
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    const items = query ? suggestions : history.length ? history : POPULAR_SEARCHES;
    if (!open || items.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlighted(h => Math.min(h + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlighted(h => Math.max(h - 1, -1));
    } else if (e.key === "Enter" && highlighted >= 0) {
      e.preventDefault();
      handleSelect(items[highlighted]);
    } else if (e.key === "Escape") {
      setOpen(false);
      setHighlighted(-1);
    }
  };

  // What to show in the dropdown
  const showSuggestions = query.trim().length > 0 && suggestions.length > 0;
  const showHistory = !query.trim() && history.length > 0;
  const showPopular = !query.trim() && history.length === 0;

  return (
    <div ref={wrapperRef} className="relative flex-1">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="flex-1 relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          />
          <input
            ref={inputRef}
            value={query}
            onChange={e => { setQuery(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="input pl-9 pr-8"
            autoComplete="off"
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X size={14} />
            </button>
          )}
        </div>
        <button type="submit" className="btn-primary px-5 shrink-0">
          Search
        </button>
      </form>

      {/* Dropdown */}
      {open && (
        <div className="absolute top-full left-0 right-16 mt-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl z-50 overflow-hidden">

          {/* Typing — show matching suggestions */}
          {showSuggestions && (
            <ul>
              {suggestions.map((s, i) => {
                const q = query.toLowerCase();
                const idx = s.toLowerCase().indexOf(q);
                const before = s.slice(0, idx);
                const match = s.slice(idx, idx + query.length);
                const after = s.slice(idx + query.length);
                return (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => handleSelect(s)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                        highlighted === i
                          ? "bg-gray-100 dark:bg-gray-800"
                          : "hover:bg-gray-50 dark:hover:bg-gray-800"
                      }`}>
                      <Search size={14} className="text-gray-400 shrink-0" />
                      <span className="text-sm text-gray-800 dark:text-gray-200">
                        {before}
                        <strong className="text-brand-600">{match}</strong>
                        {after}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Not typing — show search history */}
          {showHistory && (
            <>
              <div className="px-4 pt-3 pb-1">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Recent searches</p>
              </div>
              <ul>
                {history.map((h, i) => (
                  <li key={h}>
                    <button
                      type="button"
                      onClick={() => handleSelect(h)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors group ${
                        highlighted === i
                          ? "bg-gray-100 dark:bg-gray-800"
                          : "hover:bg-gray-50 dark:hover:bg-gray-800"
                      }`}>
                      <Clock size={14} className="text-gray-400 shrink-0" />
                      <span className="text-sm text-gray-700 dark:text-gray-300 flex-1">{h}</span>
                      <span
                        onClick={(e) => handleRemoveHistory(e, h)}
                        className="hidden group-hover:flex text-gray-400 hover:text-gray-600 cursor-pointer">
                        <X size={12} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="border-t border-gray-100 dark:border-gray-800 px-4 pt-3 pb-1 mt-1">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Popular</p>
              </div>
              <ul>
                {POPULAR_SEARCHES.slice(0, 4).map((p, i) => (
                  <li key={p}>
                    <button
                      type="button"
                      onClick={() => handleSelect(p)}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                      <TrendingUp size={14} className="text-brand-400 shrink-0" />
                      <span className="text-sm text-gray-700 dark:text-gray-300">{p}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {/* Not typing, no history — show popular */}
          {showPopular && (
            <>
              <div className="px-4 pt-3 pb-1">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Popular searches</p>
              </div>
              <ul>
                {POPULAR_SEARCHES.map((p, i) => (
                  <li key={p}>
                    <button
                      type="button"
                      onClick={() => handleSelect(p)}
                      className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                        highlighted === i
                          ? "bg-gray-100 dark:bg-gray-800"
                          : "hover:bg-gray-50 dark:hover:bg-gray-800"
                      }`}>
                      <TrendingUp size={14} className="text-brand-400 shrink-0" />
                      <span className="text-sm text-gray-700 dark:text-gray-300">{p}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {/* Typing but no matches */}
          {query.trim() && suggestions.length === 0 && (
            <div className="px-4 py-3 text-sm text-gray-400">
              No suggestions for &ldquo;{query}&rdquo; — press Enter to search
            </div>
          )}
        </div>
      )}
    </div>
  );
}