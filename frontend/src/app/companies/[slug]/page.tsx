import { Metadata } from "next";
import { notFound } from "next/navigation";
import { MapPin, Users, Briefcase, Globe, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";

async function getCompany(slug: string) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/companies/${slug}`, { next: { revalidate: 300 } });
    if (!res.ok) return null;
    const data = await res.json();
    return data.data;
  } catch { return null; }
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const company = await getCompany(params.slug);
  if (!company) return { title: "Company not found" };
  return {
    title: `${company.name} — Company Profile`,
    description: company.description?.slice(0, 160),
  };
}

export default async function CompanyDetailPage({ params }: { params: { slug: string } }) {
  const company = await getCompany(params.slug);
  if (!company) notFound();

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-10">
        <div className="flex items-start gap-4 mb-8">
          {company.logo && (
            <img src={company.logo} alt={company.name} className="w-16 h-16 rounded-lg object-cover border border-gray-200 dark:border-gray-700" />
          )}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">{company.name}</h1>
              {company.isVerified && <CheckCircle2 className="w-5 h-5 text-brand-600" />}
            </div>
            <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-500 dark:text-gray-400">
              {(company.location?.city || company.location?.country) && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  {[company.location?.city, company.location?.country].filter(Boolean).join(", ")}
                </span>
              )}
              {company.size && (
                <span className="flex items-center gap-1"><Users className="w-4 h-4" />{company.size} employees</span>
              )}
              {company.industry && (
                <span className="flex items-center gap-1"><Briefcase className="w-4 h-4" />{company.industry}</span>
              )}
              {company.website && (
                <a href={company.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-brand-600 hover:underline">
                  <Globe className="w-4 h-4" />Website
                </a>
              )}
            </div>
          </div>
        </div>

        {company.description && (
          <p className="text-gray-700 dark:text-gray-300 mb-10 leading-relaxed">{company.description}</p>
        )}

        <h2 className="text-lg font-semibold mb-4">Open Positions</h2>
        {company.activeJobs?.length ? (
          <div className="grid gap-3">
            {company.activeJobs.map((job: any) => (
              <Link
                key={job._id}
                href={`/jobs/${job.slug}`}
                className="block p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-brand-400 transition-colors"
              >
                <div className="font-medium">{job.title}</div>
                <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {[job.location?.city, job.location?.country].filter(Boolean).join(", ")} · {job.workMode} · {job.type}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-500 dark:text-gray-400">No open positions right now.</p>
        )}
      </main>
    </>
  );
}