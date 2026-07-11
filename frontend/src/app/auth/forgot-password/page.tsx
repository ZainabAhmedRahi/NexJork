"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import { Loader2, CheckCircle2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";

const schema = z.object({ email: z.string().email("Enter a valid email") });
type FormData = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    try {
      await api.post("/auth/forgot-password", data);
      setSent(true);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="text-2xl font-bold text-brand-600">NexJork</Link>
        </div>
        <div className="card">
          {sent ? (
            <div className="text-center py-4">
              <CheckCircle2 size={48} className="text-green-500 mx-auto mb-4" />
              <h2 className="text-lg font-semibold mb-2">Check your inbox</h2>
              <p className="text-gray-500 text-sm">If an account exists for that email, we've sent a password reset link. Check your spam folder too.</p>
              <Link href="/auth/login" className="btn-primary mt-5 mx-auto w-fit justify-center">Back to sign in</Link>
            </div>
          ) : (
            <>
              <div className="mb-5">
                <h1 className="text-xl font-semibold">Reset your password</h1>
                <p className="text-gray-500 text-sm mt-1">Enter your email and we'll send you a reset link.</p>
              </div>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label className="label">Email address</label>
                  <input {...register("email")} type="email" className="input" placeholder="you@example.com" />
                  {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
                </div>
                <button type="submit" disabled={isLoading} className="btn-primary w-full justify-center py-2.5">
                  {isLoading ? <><Loader2 size={16} className="animate-spin" />Sending...</> : "Send reset link"}
                </button>
              </form>
              <Link href="/auth/login" className="flex items-center justify-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mt-4">
                <ArrowLeft size={13} /> Back to sign in
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
