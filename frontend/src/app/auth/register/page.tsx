"use client";
import { useState, Suspense } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Briefcase, Search } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/auth.store";

const schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email"),
  password: z.string().min(8, "At least 8 characters").regex(/[A-Z]/, "Needs uppercase").regex(/[0-9]/, "Needs a number"),
  role: z.enum(["jobseeker", "employer"]),
});

type FormData = z.infer<typeof schema>;

function RegisterForm() {
  const [showPass, setShowPass] = useState(false);
  const { register: authRegister, isLoading } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const defaultRole = (searchParams.get("role") as "jobseeker" | "employer") || "jobseeker";
  const redirectTo = searchParams.get("redirect");

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { role: defaultRole },
  });

  const role = watch("role");

  const onSubmit = async (data: FormData) => {
    try {
      await authRegister(data);
      toast.success("Account created! Check your email to verify.");
      router.push(redirectTo || (data.role === "employer" ? "/employer/dashboard" : "/dashboard"));
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Registration failed");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="text-2xl font-bold text-brand-600">NexJork</Link>
          <h1 className="text-xl font-semibold mt-4">Create your account</h1>
          <p className="text-gray-500 text-sm mt-1">Already have an account? <Link href="/auth/login" className="text-brand-600 hover:underline">Sign in</Link></p>
        </div>

        <div className="card">
          {/* Role selector */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            {[
              { value: "jobseeker", label: "Job seeker", icon: Search, desc: "Find your next role" },
              { value: "employer", label: "Employer", icon: Briefcase, desc: "Hire top talent" },
            ].map(({ value, label, icon: Icon, desc }) => (
              <button key={value} type="button" onClick={() => setValue("role", value as "jobseeker" | "employer")}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-lg border-2 transition-all text-center ${
                  role === value
                    ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20"
                    : "border-gray-200 dark:border-gray-700 hover:border-gray-300"
                }`}>
                <Icon size={20} className={role === value ? "text-brand-600" : "text-gray-400"} />
                <span className={`text-sm font-medium ${role === value ? "text-brand-700 dark:text-brand-300" : ""}`}>{label}</span>
                <span className="text-xs text-gray-400">{desc}</span>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="label">Full name</label>
              <input {...register("name")} placeholder="John Doe" className="input" />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="label">Email</label>
              <input {...register("email")} type="email" placeholder="you@example.com" className="input" />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input {...register("password")} type={showPass ? "text" : "password"} placeholder="Min 8 chars, 1 uppercase, 1 number" className="input pr-10" />
                <button type="button" onClick={() => setShowPass(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>
            <button type="submit" disabled={isLoading} className="btn-primary w-full justify-center py-2.5">
              {isLoading ? <><Loader2 size={16} className="animate-spin" />Creating account...</> : "Create account"}
            </button>
            <p className="text-xs text-center text-gray-400">
              By signing up you agree to our <Link href="/terms" className="text-brand-600 hover:underline">Terms</Link> and <Link href="/privacy" className="text-brand-600 hover:underline">Privacy Policy</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterForm />
    </Suspense>
  );
}
