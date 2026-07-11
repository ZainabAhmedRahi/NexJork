"use client";
import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Mail, Phone, Loader2, Send, CheckCircle2, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import api from "@/lib/api";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-contact"],
    queryFn: async () => {
      const { data } = await api.get("/public/admin-contact");
      return data.data as { email: string; phone: string | null };
    },
    retry: false,
  });

  const copyEmail = async () => {
    if (!data?.email) return;
    try {
      await navigator.clipboard.writeText(data.email);
      setCopied(true);
      toast.success("Email copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy — please select and copy manually");
    }
  };

  const submit = useMutation({
    mutationFn: () => api.post("/public/contact", form),
    onSuccess: () => {
      setSent(true);
      setForm({ name: "", email: "", message: "" });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "Couldn't send your message. Please try again.");
    },
  });

  const handleChange = (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm(prev => ({ ...prev, [key]: e.target.value }));

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-gray-950">
      <Navbar />
      <main className="flex-1 max-w-2xl mx-auto px-4 py-16 w-full">
        <h1 className="text-3xl font-bold mb-3">Contact us</h1>
        <p className="text-gray-500 leading-relaxed mb-10">
          Have a question about your account, a job post, or billing? Send us a message and we'll get back to you.
        </p>

        {sent ? (
          <div className="card text-center py-10">
            <CheckCircle2 size={36} className="mx-auto text-green-600 mb-3" />
            <p className="font-medium">Message sent — we'll get back to you soon.</p>
            <button onClick={() => setSent(false)} className="btn-secondary text-sm mt-5">
              Send another message
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => { e.preventDefault(); submit.mutate(); }}
            className="card space-y-4"
          >
            <div>
              <label className="label">Your name</label>
              <input
                required minLength={2} maxLength={100}
                value={form.name} onChange={handleChange("name")}
                className="input" placeholder="Jane Doe"
              />
            </div>
            <div>
              <label className="label">Your email</label>
              <input
                required type="email"
                value={form.email} onChange={handleChange("email")}
                className="input" placeholder="jane@example.com"
              />
            </div>
            <div>
              <label className="label">Message</label>
              <textarea
                required minLength={10} maxLength={2000} rows={5}
                value={form.message} onChange={handleChange("message")}
                className="input resize-none" placeholder="How can we help?"
              />
            </div>
            <button
              type="submit"
              disabled={submit.isPending}
              className="btn-primary text-sm gap-2 disabled:opacity-50"
            >
              {submit.isPending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
              {submit.isPending ? "Sending..." : "Send message"}
            </button>
          </form>
        )}

        {!isLoading && data?.email && (
          <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-800 space-y-2">
            <p className="text-xs text-gray-400 mb-3">Or reach us directly:</p>
            <button
              onClick={copyEmail}
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-brand-600 w-full"
            >
              <Mail size={15} />
              <span>{data.email}</span>
              {copied ? <Check size={14} className="text-green-600 ml-1" /> : <Copy size={14} className="ml-1 opacity-50" />}
            </button>
            {data.phone && (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Phone size={15} />
                <span>{data.phone}</span>
              </div>
            )}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}