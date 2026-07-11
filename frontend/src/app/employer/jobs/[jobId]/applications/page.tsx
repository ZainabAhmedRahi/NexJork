"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useJobApplicants } from "@/hooks";
import { ChevronDown, FileText, Mail, MapPin, Star, CheckCircle2, XCircle, Clock, Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import Navbar from "@/components/layout/Navbar";
import api from "@/lib/api";
import type { ApplicationStatus } from "@/types";

const STATUSES: { value: ApplicationStatus; label: string }[] = [
  { value: "under_review", label: "Under Review" },
  { value: "shortlisted", label: "Shortlist" },
  { value: "interview_scheduled", label: "Schedule Interview" },
  { value: "interviewed", label: "Interviewed" },
  { value: "offer_extended", label: "Extend Offer" },
  { value: "hired", label: "Hire" },
  { value: "rejected", label: "Reject" },
];

const STATUS_COLOR: Record<string, string> = {
  applied: "text-sky-600 bg-sky-50 dark:bg-sky-900/20",
  under_review: "text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20",
  shortlisted: "text-plum-600 bg-plum-50 dark:bg-plum-900/20",
  interview_scheduled: "text-brand-600 bg-brand-50 dark:bg-brand-900/20",
  interviewed: "text-brand-600 bg-brand-50 dark:bg-brand-900/20",
  offer_extended: "text-green-600 bg-green-50 dark:bg-green-900/20",
  hired: "text-green-700 bg-green-100 dark:bg-green-900/30",
  rejected: "text-red-500 bg-red-50 dark:bg-red-900/20",
  withdrawn: "text-gray-500 bg-gray-100 dark:bg-gray-800",
};

export default function ApplicantsPage({ params }: { params: { jobId: string } }) {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedApp, setSelectedApp] = useState<any>(null);
  const qc = useQueryClient();

  const { data, isLoading } = useJobApplicants(params.jobId, page);

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.patch(`/applications/${id}/status`, { status }),
    onSuccess: () => {
      toast.success("Status updated");
      qc.invalidateQueries({ queryKey: ["applicants", params.jobId] });
      if (selectedApp) setSelectedApp((a: any) => ({ ...a, status: updateStatus.variables?.status }));
    },
    onError: () => toast.error("Failed to update status"),
  });

  const apps = data?.data ?? [];
  const filtered = statusFilter ? apps.filter((a: any) => a.status === statusFilter) : apps;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Link href="/employer/dashboard" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6">
          <ArrowLeft size={14} /> Back to dashboard
        </Link>

        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Applicants</h1>
          <div className="flex items-center gap-3">
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="input w-auto text-sm py-1.5">
              <option value="">All statuses</option>
              {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <span className="text-sm text-gray-500">{data?.pagination?.total ?? 0} total</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Applicant list */}
          <div className="lg:col-span-1 space-y-3">
            {isLoading ? (
              [...Array(4)].map((_, i) => <div key={i} className="card h-24 animate-pulse bg-gray-100 dark:bg-gray-800" />)
            ) : filtered.length === 0 ? (
              <div className="card text-center py-10">
                <p className="text-gray-400 text-sm">No applicants yet</p>
              </div>
            ) : (
              filtered.map((app: any) => (
                <button key={app._id} onClick={() => setSelectedApp(app)}
                  className={`card w-full text-left hover:border-brand-300 dark:hover:border-brand-700 transition-all ${selectedApp?._id === app._id ? "border-brand-500 dark:border-brand-500" : ""}`}>
                  <div className="flex items-start gap-3">
                    {app.applicant?.avatar ? (
                      <img src={app.applicant.avatar} alt={app.applicant.name} className="w-9 h-9 rounded-full object-cover shrink-0" />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center text-brand-600 text-sm font-bold shrink-0">
                        {app.applicant?.name?.[0]}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{app.applicant?.name}</p>
                      <p className="text-xs text-gray-400 truncate">{app.applicant?.headline || app.applicant?.email}</p>
                      <div className="flex items-center justify-between mt-1.5">
                        <span className={`badge text-[10px] ${STATUS_COLOR[app.status]}`}>{app.status.replace("_", " ")}</span>
                        <span className="text-[10px] text-gray-400">{formatDistanceToNow(new Date(app.createdAt), { addSuffix: true })}</span>
                      </div>
                    </div>
                  </div>
                </button>
              ))
            )}

            {/* Pagination */}
            {data?.pagination?.totalPages > 1 && (
              <div className="flex gap-2 pt-2">
                <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-secondary text-xs py-1 flex-1 justify-center disabled:opacity-40">Prev</button>
                <button disabled={page >= data.pagination.totalPages} onClick={() => setPage(p => p + 1)} className="btn-secondary text-xs py-1 flex-1 justify-center disabled:opacity-40">Next</button>
              </div>
            )}
          </div>

          {/* Applicant detail */}
          <div className="lg:col-span-2">
            {!selectedApp ? (
              <div className="card h-full flex items-center justify-center py-20">
                <p className="text-gray-400 text-sm">Select an applicant to view details</p>
              </div>
            ) : (
              <div className="card space-y-5">
                {/* Header */}
                <div className="flex items-start gap-4">
                  {selectedApp.applicant?.avatar ? (
                    <img src={selectedApp.applicant.avatar} alt="" className="w-16 h-16 rounded-full object-cover border border-gray-200 dark:border-gray-700" />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center text-brand-600 text-xl font-bold">
                      {selectedApp.applicant?.name?.[0]}
                    </div>
                  )}
                  <div className="flex-1">
                    <h2 className="text-lg font-bold">{selectedApp.applicant?.name}</h2>
                    {selectedApp.applicant?.headline && <p className="text-gray-500 text-sm">{selectedApp.applicant.headline}</p>}
                    <div className="flex flex-wrap gap-3 mt-1.5 text-xs text-gray-400">
                      {selectedApp.applicant?.email && (
                        <a href={`mailto:${selectedApp.applicant.email}`} className="flex items-center gap-1 hover:text-brand-600">
                          <Mail size={11} />{selectedApp.applicant.email}
                        </a>
                      )}
                      {selectedApp.applicant?.location && (
                        <span className="flex items-center gap-1"><MapPin size={11} />{selectedApp.applicant.location}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Skills */}
                {selectedApp.applicant?.skills?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Skills</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedApp.applicant.skills.map((s: string) => (
                        <span key={s} className="badge bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400 text-xs">{s}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Cover letter */}
                {selectedApp.coverLetter && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Cover letter</p>
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-line">
                      {selectedApp.coverLetter}
                    </div>
                  </div>
                )}

                {/* Resume */}
                {selectedApp.resumeUrl && (
                  <a href={selectedApp.resumeUrl} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-2 text-sm text-brand-600 hover:underline">
                    <FileText size={15} />View resume (PDF)
                  </a>
                )}

                {/* Status update */}
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Update status</p>
                  <div className="flex flex-wrap gap-2">
                    {STATUSES.map(({ value, label }) => (
                      <button key={value}
                        onClick={() => updateStatus.mutate({ id: selectedApp._id, status: value })}
                        disabled={updateStatus.isPending || selectedApp.status === value}
                        className={`text-xs px-3 py-1.5 rounded-lg border transition-all disabled:opacity-40 ${
                          selectedApp.status === value
                            ? "border-brand-500 text-brand-600 bg-brand-50 dark:bg-brand-900/20"
                            : "border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-300"
                        }`}>
                        {updateStatus.isPending && updateStatus.variables?.id === selectedApp._id ? (
                          <Loader2 size={11} className="animate-spin inline mr-1" />
                        ) : null}
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Timeline */}
                {selectedApp.statusHistory?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Timeline</p>
                    <div className="space-y-2">
                      {selectedApp.statusHistory.map((h: any, i: number) => (
                        <div key={i} className="flex items-center gap-2.5 text-xs text-gray-500">
                          <CheckCircle2 size={13} className="text-green-500 shrink-0" />
                          <span className="capitalize">{h.status.replace("_", " ")}</span>
                          <span className="text-gray-400">— {formatDistanceToNow(new Date(h.changedAt), { addSuffix: true })}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
