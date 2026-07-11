"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Upload, Building2, CheckCircle2 } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";
import Navbar from "@/components/layout/Navbar";
import api from "@/lib/api";

const schema = z.object({
  name: z.string().min(2).max(200),
  industry: z.string().min(1, "Select an industry"),
  description: z.string().max(5000).optional(),
  website: z.string().url("Enter a valid URL").optional().or(z.literal("")),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  size: z.enum(["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"]).optional(),
  founded: z.string().optional(),
  locationCity: z.string().optional(),
  locationCountry: z.string().optional(),
  linkedin: z.string().optional(),
  twitter: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const INDUSTRIES = ["Technology", "Finance", "Healthcare", "Education", "Retail", "Manufacturing", "Consulting", "Media", "Real Estate", "Logistics", "Legal", "Other"];
const SIZES = ["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"];

export default function CompanyProfilePage() {
  const qc = useQueryClient();
  const logoRef = useRef<HTMLInputElement>(null);

  const { data: existing, isLoading } = useQuery({
    queryKey: ["my-company"],
    queryFn: async () => {
      try {
        const { data } = await api.get("/companies/mine");
        return data.data;
      } catch { return null; }
    },
  });

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    values: existing ? {
      name: existing.name,
      industry: existing.industry,
      description: existing.description || "",
      website: existing.website || "",
      email: existing.email || "",
      phone: existing.phone || "",
      size: existing.size,
      founded: existing.founded?.toString() || "",
      locationCity: existing.location?.city || "",
      locationCountry: existing.location?.country || "",
      linkedin: existing.socialLinks?.linkedin || "",
      twitter: existing.socialLinks?.twitter || "",
    } : undefined,
  });

  const saveMutation = useMutation({
    mutationFn: async (values: FormData) => {
      const payload = {
        name: values.name,
        industry: values.industry,
        description: values.description,
        website: values.website,
        email: values.email,
        phone: values.phone,
        size: values.size,
        founded: values.founded ? parseInt(values.founded) : undefined,
        location: { city: values.locationCity, country: values.locationCountry },
        socialLinks: { linkedin: values.linkedin, twitter: values.twitter },
      };
      if (existing) return api.put(`/companies/${existing._id}`, payload);
      return api.post("/companies", payload);
    },
    onSuccess: () => {
      toast.success(existing ? "Company updated!" : "Company created! Pending admin approval.");
      qc.invalidateQueries({ queryKey: ["my-company"] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || "Failed to save company"),
  });

  const uploadLogo = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData(); fd.append("logo", file);
      return api.post("/companies/logo", fd, { headers: { "Content-Type": "multipart/form-data" } });
    },
    onSuccess: () => { toast.success("Logo uploaded!"); qc.invalidateQueries({ queryKey: ["my-company"] }); },
    onError: () => toast.error("Failed to upload logo"),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <Navbar />
        <div className="flex items-center justify-center h-64">
          <Loader2 className="animate-spin text-brand-600" size={32} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-2">{existing ? "Edit company profile" : "Create company profile"}</h1>
        <p className="text-gray-500 text-sm mb-6">Your company profile will be reviewed by our team before going live.</p>

        {/* Status banner */}
        {existing && (
          <div className={`card mb-5 flex items-center gap-3 ${
            existing.status === "approved" ? "border-green-200 bg-green-50 dark:bg-green-900/10" :
            existing.status === "pending" ? "border-amber-200 bg-amber-50 dark:bg-amber-900/10" :
            "border-red-200 bg-red-50 dark:bg-red-900/10"
          }`}>
            {existing.status === "approved" ? <CheckCircle2 size={18} className="text-green-600" /> : <Building2 size={18} className="text-amber-600" />}
            <div>
              <p className="text-sm font-medium capitalize">{existing.status === "approved" ? "Company verified ✓" : `Status: ${existing.status}`}</p>
              {existing.status === "pending" && <p className="text-xs text-gray-500">Your company is under review. You'll be notified once approved.</p>}
            </div>
            {existing.plan && (
              <span className="ml-auto badge bg-brand-50 dark:bg-brand-900/20 text-brand-600 capitalize">{existing.plan} plan</span>
            )}
          </div>
        )}

        {/* Logo upload */}
        <div className="card mb-5">
          <div className="flex items-center gap-4">
            {existing?.logo ? (
              <img src={existing.logo} alt={existing.name} className="w-16 h-16 rounded-xl object-cover border border-gray-200 dark:border-gray-700" />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-plum-50 dark:bg-plum-900/20 flex items-center justify-center text-plum-600 text-2xl font-bold">
                {existing?.name?.[0] || "C"}
              </div>
            )}
            <div>
              <p className="text-sm font-medium">Company logo</p>
              <p className="text-xs text-gray-400 mb-2">PNG, JPG or SVG · Max 3MB</p>
              <button onClick={() => logoRef.current?.click()} className="btn-secondary text-xs py-1.5 gap-1.5">
                {uploadLogo.isPending ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                {uploadLogo.isPending ? "Uploading..." : "Upload logo"}
              </button>
              <input ref={logoRef} type="file" accept="image/*" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) uploadLogo.mutate(f); }} />
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit(v => saveMutation.mutate(v))} className="space-y-5">
          <div className="card space-y-4">
            <h2 className="font-semibold text-sm text-gray-500 uppercase tracking-wider">Company details</h2>
            <div>
              <label className="label">Company name *</label>
              <input {...register("name")} className="input" placeholder="Acme Corporation" />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Industry *</label>
                <select {...register("industry")} className="input">
                  <option value="">Select industry</option>
                  {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
                </select>
                {errors.industry && <p className="text-red-500 text-xs mt-1">{errors.industry.message}</p>}
              </div>
              <div>
                <label className="label">Company size</label>
                <select {...register("size")} className="input">
                  <option value="">Select size</option>
                  {SIZES.map(s => <option key={s} value={s}>{s} employees</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label">About the company</label>
              <textarea {...register("description")} rows={5} className="input resize-none"
                placeholder="Describe your company, culture, mission, and what makes it a great place to work..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Founded year</label>
                <input {...register("founded")} className="input" placeholder="e.g. 2010" type="number" />
              </div>
              <div>
                <label className="label">Company email</label>
                <input {...register("email")} className="input" placeholder="jobs@company.com" />
              </div>
            </div>
          </div>

          <div className="card space-y-4">
            <h2 className="font-semibold text-sm text-gray-500 uppercase tracking-wider">Location</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">City</label>
                <input {...register("locationCity")} className="input" placeholder="Karachi" />
              </div>
              <div>
                <label className="label">Country</label>
                <input {...register("locationCountry")} className="input" placeholder="Pakistan" />
              </div>
            </div>
          </div>

          <div className="card space-y-4">
            <h2 className="font-semibold text-sm text-gray-500 uppercase tracking-wider">Links</h2>
            <div>
              <label className="label">Website</label>
              <input {...register("website")} className="input" placeholder="https://yourcompany.com" />
              {errors.website && <p className="text-red-500 text-xs mt-1">{errors.website.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">LinkedIn</label>
                <input {...register("linkedin")} className="input" placeholder="https://linkedin.com/company/..." />
              </div>
              <div>
                <label className="label">Twitter / X</label>
                <input {...register("twitter")} className="input" placeholder="https://twitter.com/..." />
              </div>
            </div>
          </div>

          <button type="submit" disabled={saveMutation.isPending} className="btn-primary w-full justify-center py-3 text-base">
            {saveMutation.isPending ? <><Loader2 size={16} className="animate-spin" />Saving...</> : existing ? "Save changes" : "Create company"}
          </button>
        </form>
      </div>
    </div>
  );
}
