"use client";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import api from "@/lib/api";

const schema = z.object({
  title: z.string().min(3, "At least 3 characters").max(200),
  description: z.string().min(50, "At least 50 characters"),
  requirements: z.string().optional(),
  responsibilities: z.string().optional(),
  benefits: z.string().optional(),
  type: z.enum(["full-time", "part-time", "contract", "freelance", "internship"]),
  workMode: z.enum(["onsite", "remote", "hybrid"]),
  experienceLevel: z.enum(["entry", "mid", "senior", "lead", "executive"]),
  category: z.string().min(1, "Select a category"),
  locationCity: z.string().optional(),
  locationCountry: z.string().optional(),
  salaryMin: z.string().optional(),
  salaryMax: z.string().optional(),
  salaryCurrency: z.string().default("USD"),
  salaryPeriod: z.enum(["hourly", "monthly", "yearly"]).default("yearly"),
  salaryDisclosed: z.boolean().default(true),
  skills: z.string().optional(),
  isUrgent: z.boolean().default(false),
});

type FormData = z.infer<typeof schema>;

const CATEGORIES = ["Engineering", "Design", "Marketing", "Finance", "Healthcare", "Education", "Sales", "Operations", "HR", "Legal", "Product", "Data"];

export default function EditJobPage({ params }: { params: { jobId: string } }) {
  const router = useRouter();
  const qc = useQueryClient();

  // The public getJob endpoint only returns active jobs looked up by slug,
  // which won't work for jobs that are pending/paused/expired, so we pull
  // from the employer's own job list and find this one by id instead.
  const { data: job, isLoading } = useQuery({
    queryKey: ["employer-job", params.jobId],
    queryFn: async () => {
      const { data } = await api.get("/jobs/employer/my-jobs", { params: { limit: 100 } });
      const found = data.data.find((j: any) => j._id === params.jobId);
      if (!found) throw new Error("Job not found");
      return found;
    },
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { type: "full-time", workMode: "onsite", experienceLevel: "mid", salaryCurrency: "USD", salaryPeriod: "yearly", salaryDisclosed: true },
  });

  useEffect(() => {
    if (!job) return;
    reset({
      title: job.title,
      description: job.description,
      requirements: job.requirements,
      responsibilities: job.responsibilities,
      benefits: job.benefits,
      type: job.type,
      workMode: job.workMode,
      experienceLevel: job.experienceLevel,
      category: job.category,
      locationCity: job.location?.city,
      locationCountry: job.location?.country,
      salaryMin: job.salary?.min?.toString() ?? "",
      salaryMax: job.salary?.max?.toString() ?? "",
      salaryCurrency: job.salary?.currency ?? "USD",
      salaryPeriod: job.salary?.period ?? "yearly",
      salaryDisclosed: job.salary?.disclosed ?? true,
      skills: job.skills?.join(", ") ?? "",
      isUrgent: job.isUrgent,
    });
  }, [job, reset]);

  const mutation = useMutation({
    mutationFn: async (values: FormData) => {
      const skillsArr = values.skills ? values.skills.split(",").map(s => s.trim()).filter(Boolean) : [];
      const payload = {
        title: values.title,
        description: values.description,
        requirements: values.requirements,
        responsibilities: values.responsibilities,
        benefits: values.benefits,
        type: values.type,
        workMode: values.workMode,
        experienceLevel: values.experienceLevel,
        category: values.category,
        location: { city: values.locationCity, country: values.locationCountry },
        salary: {
          min: values.salaryMin ? Number(values.salaryMin) : undefined,
          max: values.salaryMax ? Number(values.salaryMax) : undefined,
          currency: values.salaryCurrency,
          period: values.salaryPeriod,
          disclosed: values.salaryDisclosed,
        },
        skills: skillsArr,
        isUrgent: values.isUrgent,
      };
      return api.put(`/jobs/${params.jobId}`, payload);
    },
    onSuccess: () => {
      toast.success("Job updated");
      qc.invalidateQueries({ queryKey: ["employer-jobs"] });
      router.push("/employer/dashboard");
    },
    onError: (err: any) => toast.error(err.response?.data?.message || "Failed to update job"),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-20 flex justify-center">
          <Loader2 size={24} className="animate-spin text-gray-400" />
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <Navbar />
        <div className="max-w-lg mx-auto px-4 py-20 text-center">
          <p className="text-gray-500 mb-4">Job not found, or you don't have access to edit it.</p>
          <Link href="/employer/dashboard" className="btn-primary">Back to dashboard</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Link href="/employer/dashboard" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6">
          <ArrowLeft size={14} /> Back to dashboard
        </Link>
        <h1 className="text-2xl font-bold mb-6">Edit job</h1>

        <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-5">
          {/* Basic info */}
          <div className="card space-y-4">
            <h2 className="font-semibold text-sm text-gray-500 uppercase tracking-wider">Basic information</h2>

            <div>
              <label className="label">Job title *</label>
              <input {...register("title")} className="input" placeholder="e.g. Senior React Developer" />
              {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Job type *</label>
                <select {...register("type")} className="input">
                  {["full-time", "part-time", "contract", "freelance", "internship"].map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Work mode *</label>
                <select {...register("workMode")} className="input">
                  {["onsite", "remote", "hybrid"].map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Experience level *</label>
                <select {...register("experienceLevel")} className="input">
                  {["entry", "mid", "senior", "lead", "executive"].map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Category *</label>
                <select {...register("category")} className="input">
                  <option value="">Select category</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category.message}</p>}
              </div>
            </div>
          </div>

          {/* Location & Salary */}
          <div className="card space-y-4">
            <h2 className="font-semibold text-sm text-gray-500 uppercase tracking-wider">Location & Salary</h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">City</label>
                <input {...register("locationCity")} className="input" placeholder="e.g. New York" />
              </div>
              <div>
                <label className="label">Country</label>
                <input {...register("locationCountry")} className="input" placeholder="e.g. United States" />
              </div>
            </div>

            <div>
              <label className="label">Salary range (optional)</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input {...register("salaryMin")} className="input" placeholder="Min" type="number" />
                <input {...register("salaryMax")} className="input" placeholder="Max" type="number" />
                <select {...register("salaryCurrency")} className="input">
                  {["USD", "EUR", "GBP", "PKR", "INR"].map(c => <option key={c}>{c}</option>)}
                </select>
                <select {...register("salaryPeriod")} className="input">
                  {["hourly", "monthly", "yearly"].map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input {...register("salaryDisclosed")} type="checkbox" className="accent-brand-600" />
              <span className="text-sm text-gray-700 dark:text-gray-300">Show salary publicly</span>
            </label>
          </div>

          {/* Description */}
          <div className="card space-y-4">
            <h2 className="font-semibold text-sm text-gray-500 uppercase tracking-wider">Job details</h2>

            <div>
              <label className="label">Job description *</label>
              <textarea {...register("description")} rows={6} className="input resize-none"
                placeholder="Describe the role, team, and what makes it exciting..." />
              {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description.message}</p>}
            </div>

            <div>
              <label className="label">Responsibilities</label>
              <textarea {...register("responsibilities")} rows={4} className="input resize-none" placeholder="Key responsibilities..." />
            </div>

            <div>
              <label className="label">Requirements</label>
              <textarea {...register("requirements")} rows={4} className="input resize-none" placeholder="Must-have qualifications and experience..." />
            </div>

            <div>
              <label className="label">Benefits & perks</label>
              <textarea {...register("benefits")} rows={3} className="input resize-none" placeholder="Health insurance, stock options, unlimited PTO..." />
            </div>

            <div>
              <label className="label">Required skills</label>
              <input {...register("skills")} className="input" placeholder="React, Node.js, TypeScript (comma-separated)" />
              <p className="text-xs text-gray-400 mt-1">Separate skills with commas</p>
            </div>
          </div>

          {/* Options */}
          <div className="card">
            <label className="flex items-center gap-2 cursor-pointer">
              <input {...register("isUrgent")} type="checkbox" className="accent-brand-600" />
              <div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Mark as urgent</span>
                <p className="text-xs text-gray-400">Urgent badge increases visibility</p>
              </div>
            </label>
          </div>

          <button type="submit" disabled={mutation.isPending} className="btn-primary w-full justify-center py-3 text-base">
            {mutation.isPending ? <><Loader2 size={16} className="animate-spin" />Saving...</> : "Save changes"}
          </button>
        </form>
      </div>
    </div>
  );
}