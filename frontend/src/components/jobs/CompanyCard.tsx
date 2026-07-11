import Link from "next/link";
import { Users, Globe, CheckCircle2 } from "lucide-react";
import type { Company } from "@/types";

export default function CompanyCard({ company }: { company: Company }) {
  return (
    <div className="card">
      <div className="flex items-center gap-3 mb-3">
        {company.logo ? (
          <img src={company.logo} alt={company.name} className="w-12 h-12 rounded-xl object-cover border border-gray-100 dark:border-gray-800" />
        ) : (
          <div className="w-12 h-12 rounded-xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center text-brand-600 font-bold text-xl">
            {company.name[0]}
          </div>
        )}
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="font-semibold text-sm">{company.name}</h3>
            {company.isVerified && <CheckCircle2 size={14} className="text-sky-500" />}
          </div>
          <p className="text-xs text-gray-400">{company.industry}</p>
        </div>
      </div>
      {company.description && (
        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-3 mb-3">{company.description}</p>
      )}
      <div className="space-y-1.5 text-xs text-gray-500">
        {company.size && <div className="flex items-center gap-1.5"><Users size={12} />{company.size} employees</div>}
        {company.website && <div className="flex items-center gap-1.5"><Globe size={12} /><a href={company.website} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:underline truncate">{company.website.replace(/^https?:\/\//, "")}</a></div>}
      </div>
      <Link href={`/companies/${company.slug}`} className="block mt-3 text-center text-xs text-brand-600 hover:underline">
        View company → {company.totalJobs} open jobs
      </Link>
    </div>
  );
}
