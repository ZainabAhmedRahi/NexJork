import { Metadata } from "next";
import { notFound } from "next/navigation";
import { MapPin, Clock, Briefcase, DollarSign, Users, Globe, ArrowLeft, Share2 } from "lucide-react";
import Link from "next/link";
import JobApplyButton from "@/components/jobs/JobApplyButton";
import AIJobMatch from "@/components/jobs/AIJobMatch";
import CompanyCard from "@/components/jobs/CompanyCard";
import Navbar from "@/components/layout/Navbar";

async function getJob(slug: string) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/jobs/${slug}`, { next: { revalidate: 300 } });
    if (!res.ok) return null;
    const data = await res.json();
    return data.data;
  } catch { return null; }
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const job = await getJob(params.slug);
  if (!job) return { title: "Job not found" };
  return {
    title: `${job.title} at ${job.company?.name}`,
    description: job.description?.slice(0, 160),
  };
}

const TYPE_LABELS: Record<string, string> = {
  "full-time": "Full-time", "part-time": "Part-time",
  "contract": "Contract", "freelance": "Freelance", "internship": "Internship",
};
const WORK_MODE_COLORS: Record<string, string> = {
  remote: "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  hybrid: "bg-yellow-50 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300",
  onsite: "bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300",
};

export default async function JobDetailPage({ params }: { params: { slug: string } }) {
  const job = await getJob(params.slug);
  if (!job) notFound();

  const salaryText = job.salary?.disclosed && (job.salary.min || job.salary.max)
    ? `$${(job.salary.min || 0).toLocaleString()}${job.salary.max ? ` – $${job.salary.max.toLocaleString()}` : "+"} / ${job.salary.period}`
    : "Salary not disclosed";

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Link href="/jobs" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6">
          <ArrowLeft size={14} /> Back to jobs
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-5">
            {/* Header card */}
            <div className="card">
              <div className="flex items-start gap-4">
                {job.company?.logo ? (
                  <img src={job.company.logo} alt={job.company.name} className="w-16 h-16 rounded-xl object-cover border border-gray-200 dark:border-gray-700" />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center text-brand-600 font-bold text-xl">
                    {job.company?.name?.[0]}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h1 className="text-xl font-bold">{job.title}</h1>
                      <Link href={`/companies/${job.company?.slug}`} className="text-brand-600 hover:underline text-sm font-medium">
                        {job.company?.name}
                      </Link>
                    </div>
                    {job.isFeatured && (
                      <span className="badge bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 shrink-0">Featured</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <span className={`badge ${WORK_MODE_COLORS[job.workMode]}`}>{job.workMode}</span>
                    <span className="badge bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">{TYPE_LABELS[job.type]}</span>
                    <span className="badge bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">{job.experienceLevel}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5 pt-5 border-t border-gray-100 dark:border-gray-800">
                {[
                  { icon: MapPin, label: job.location?.city ? `${job.location.city}, ${job.location.country}` : "Location not specified" },
                  { icon: DollarSign, label: salaryText },
                  { icon: Briefcase, label: job.category },
                  { icon: Users, label: `${job.applicationCount} applicants` },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                    <Icon size={14} className="text-gray-400 shrink-0" />{label}
                  </div>
                ))}
              </div>

              {job.skills?.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {job.skills.map((skill: string) => (
                    <span key={skill} className="badge bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-300">{skill}</span>
                  ))}
                </div>
              )}
            </div>

            {/* Description sections */}
            {[
              { title: "Job description", content: job.description },
              { title: "Responsibilities", content: job.responsibilities },
              { title: "Requirements", content: job.requirements },
              { title: "Benefits", content: job.benefits },
            ].filter(s => s.content).map(({ title, content }) => (
              <div key={title} className="card">
                <h2 className="font-semibold mb-3">{title}</h2>
                <div className="prose prose-sm dark:prose-invert max-w-none text-gray-600 dark:text-gray-400 whitespace-pre-line leading-relaxed">
                  {content}
                </div>
              </div>
            ))}
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <div className="card sticky top-4">
              <JobApplyButton jobId={job._id} jobSlug={job.slug} />
              <div className="mt-3 flex items-center justify-between text-xs text-gray-400">
                <span>Posted {new Date(job.createdAt).toLocaleDateString()}</span>
                <span>{job.views} views</span>
              </div>
            </div>
            {job.company && <CompanyCard company={job.company} />}
            <AIJobMatch jobId={job._id} />
          </div>
        </div>
      </div>
    </div>
  );
}
