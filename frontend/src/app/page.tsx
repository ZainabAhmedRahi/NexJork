"use client";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Camera, Upload, Save, Loader2, Linkedin, Github, Globe } from "lucide-react";
import { toast } from "sonner";
import Navbar from "@/components/layout/Navbar";
import { useAuthStore } from "@/store/auth.store";
import api from "@/lib/api";

const profileSchema = z.object({
  name: z.string().min(2),
  headline: z.string().max(220).optional(),
  bio: z.string().max(2000).optional(),
  location: z.string().optional(),
  phone: z.string().optional(),
  website: z.string().optional(),
  skills: z.string().optional(),
  linkedin: z.string().optional(),
  github: z.string().optional(),
  portfolio: z.string().optional(),
});

type FormData = z.infer<typeof profileSchema>;

export default function ProfilePage() {
  const { user, fetchMe, isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const avatarRef = useRef<HTMLInputElement>(null);
  const resumeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.replace("/auth/login");
    }
  }, [isAuthenticated]);

  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm<FormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || "",
      headline: (user as any)?.headline || "",
      bio: (user as any)?.bio || "",
      location: (user as any)?.location || "",
      phone: (user as any)?.phone || "",
      website: (user as any)?.website || "",
      skills: (user as any)?.skills?.join(", ") || "",
      linkedin: (user as any)?.linkedin || "",
      github: (user as any)?.github || "",
    },
  });

  const updateProfile = useMutation({
    mutationFn: async (values: FormData) => {
      const skillsArr = values.skills ? values.skills.split(",").map(s => s.trim()).filter(Boolean) : [];
      return api.patch("/users/profile", { ...values, skills: skillsArr });
    },
    onSuccess: async (_data, values) => {
      await fetchMe();
      reset(values); // clears isDirty so Save goes back to disabled until next edit
      toast.success("Profile updated!");
    },
    onError: () => toast.error("Failed to update profile"),
  });

  const uploadAvatar = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData(); fd.append("avatar", file);
      return api.post("/users/avatar", fd, { headers: { "Content-Type": "multipart/form-data" } });
    },
    onSuccess: async () => { await fetchMe(); toast.success("Avatar updated!"); },
    onError: () => toast.error("Failed to upload avatar"),
  });

  const uploadResume = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData(); fd.append("resume", file);
      return api.post("/users/resume", fd, { headers: { "Content-Type": "multipart/form-data" } });
    },
    onSuccess: async () => { await fetchMe(); toast.success("Resume uploaded!"); },
    onError: () => toast.error("Failed to upload resume"),
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Loader2 size={32} className="animate-spin text-brand-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">Your profile</h1>

        <div className="card mb-5">
          <div className="flex items-center gap-4">
            <div className="relative">
              {avatarPreview || user?.avatar ? (
                <img src={avatarPreview || user?.avatar || ""} alt={user?.name} className="w-20 h-20 rounded-full object-cover border-2 border-gray-200 dark:border-gray-700" />
              ) : (
                <div className="w-20 h-20 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center text-brand-600 text-2xl font-bold">
                  {user?.name?.[0]}
                </div>
              )}
              <button onClick={() => avatarRef.current?.click()}
                className="absolute -bottom-1 -right-1 w-7 h-7 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full flex items-center justify-center shadow-sm hover:bg-gray-50">
                {uploadAvatar.isPending ? <Loader2 size={13} className="animate-spin text-gray-500" /> : <Camera size={13} className="text-gray-500" />}
              </button>
              <input ref={avatarRef} type="file" accept="image/*" className="hidden"
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setAvatarPreview(URL.createObjectURL(file));
                  uploadAvatar.mutate(file);
                }} />
            </div>
            <div>
              <p className="font-semibold">{user?.name}</p>
              <p className="text-sm text-gray-400">{user?.email}</p>
              <span className="badge bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400 text-xs mt-1 capitalize">{user?.role}</span>
            </div>
          </div>
        </div>

        {user?.role === "jobseeker" && (
          <div className="card mb-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-sm">Resume / CV</h3>
                <p className="text-xs text-gray-400 mt-0.5">PDF only, max 5MB</p>
              </div>
              <div className="flex items-center gap-3">
                {(user as any)?.resumeUrl && (
                  <a href={(user as any).resumeUrl} target="_blank" rel="noopener" className="text-xs text-brand-600 hover:underline">View current</a>
                )}
                <button onClick={() => resumeRef.current?.click()} className="btn-secondary text-xs py-1.5 gap-1.5">
                  {uploadResume.isPending ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                  {uploadResume.isPending ? "Uploading..." : "Upload PDF"}
                </button>
                <input ref={resumeRef} type="file" accept="application/pdf" className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) uploadResume.mutate(f); }} />
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(v => updateProfile.mutate(v))} className="space-y-5">
          <div className="card space-y-4">
            <h2 className="font-semibold text-sm text-gray-500 uppercase tracking-wider">Basic info</h2>
            <div>
              <label className="label">Full name *</label>
              <input {...register("name")} className="input" />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="label">Professional headline</label>
              <input {...register("headline")} className="input" placeholder="e.g. Senior Full-Stack Engineer" />
            </div>
            <div>
              <label className="label">Bio</label>
              <textarea {...register("bio")} rows={4} className="input resize-none" placeholder="Tell employers about yourself..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Location</label>
                <input {...register("location")} className="input" placeholder="e.g. Karachi, Pakistan" />
              </div>
              <div>
                <label className="label">Phone</label>
                <input {...register("phone")} className="input" placeholder="+92 300 000 0000" />
              </div>
            </div>
          </div>

          {user?.role === "jobseeker" && (
            <div className="card space-y-4">
              <h2 className="font-semibold text-sm text-gray-500 uppercase tracking-wider">Skills</h2>
              <div>
                <label className="label">Skills (comma-separated)</label>
                <input {...register("skills")} className="input" placeholder="React, Node.js, TypeScript, MongoDB..." />
              </div>
            </div>
          )}

          <div className="card space-y-4">
            <h2 className="font-semibold text-sm text-gray-500 uppercase tracking-wider">Links</h2>
            <div>
              <label className="label flex items-center gap-1.5"><Linkedin size={13} />LinkedIn</label>
              <input {...register("linkedin")} className="input" placeholder="https://linkedin.com/in/yourhandle" />
            </div>
            <div>
              <label className="label flex items-center gap-1.5"><Github size={13} />GitHub</label>
              <input {...register("github")} className="input" placeholder="https://github.com/yourhandle" />
            </div>
            <div>
              <label className="label flex items-center gap-1.5"><Globe size={13} />Portfolio / Website</label>
              <input {...register("website")} className="input" placeholder="https://yoursite.com" />
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="btn-secondary flex-1 justify-center py-2.5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isDirty || updateProfile.isPending}
              className="btn-primary flex-1 justify-center py-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {updateProfile.isPending ? <><Loader2 size={16} className="animate-spin" />Saving...</> : <><Save size={16} />Save changes</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}