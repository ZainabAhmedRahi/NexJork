export interface Job {
  _id: string;
  title: string;
  slug: string;
  description: string;
  requirements?: string;
  responsibilities?: string;
  benefits?: string;
  company: Company;
  postedBy: { _id: string; name: string; avatar?: string };
  type: "full-time" | "part-time" | "contract" | "freelance" | "internship";
  workMode: "onsite" | "remote" | "hybrid";
  experienceLevel: "entry" | "mid" | "senior" | "lead" | "executive";
  category: string;
  location: { city?: string; country?: string; remote?: boolean };
  salary: { min?: number; max?: number; currency: string; period: string; disclosed: boolean };
  skills: string[];
  tags: string[];
  status: "draft" | "pending" | "active" | "closed" | "expired";
  views: number;
  applicationCount: number;
  isFeatured: boolean;
  isUrgent: boolean;
  expiresAt: string;
  createdAt: string;
}

export interface Company {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  logo?: string;
  industry: string;
  size?: string;
  website?: string;
  location: { city?: string; country?: string };
  isVerified: boolean;
  plan: "free" | "pro" | "enterprise";
  totalJobs: number;
  owner?: string;
}

export type TeamRole = "owner" | "admin" | "recruiter";

export interface CompanyMember {
  user: { _id: string; name: string; email: string; avatar?: string };
  role: "admin" | "recruiter";
  joinedAt: string;
}

export interface CompanyInvite {
  _id: string;
  email: string;
  role: "admin" | "recruiter";
  status: "pending" | "accepted" | "revoked" | "expired";
  expiresAt: string;
  createdAt: string;
  inviteUrl: string;
}

export interface CompanyTeam {
  owner: { _id: string; name: string; email: string; avatar?: string };
  members: CompanyMember[];
  invites: CompanyInvite[];
  plan: "free" | "pro" | "enterprise";
  seatLimit: number;
  seatsUsed: number;
}

export interface InvitePreview {
  companyName: string;
  companyLogo?: string;
  email: string;
  role: "admin" | "recruiter";
  status: "pending" | "accepted" | "revoked" | "expired";
}

export interface Application {
  _id: string;
  job: Job;
  applicant: { _id: string; name: string; email: string; avatar?: string; headline?: string; resumeUrl?: string; skills?: string[] };
  company: Company;
  coverLetter?: string;
  resumeUrl?: string;
  status: ApplicationStatus;
  statusHistory: { status: string; changedAt: string; note?: string }[];
  createdAt: string;
}

export type ApplicationStatus =
  | "applied" | "under_review" | "shortlisted"
  | "interview_scheduled" | "interviewed"
  | "offer_extended" | "hired" | "rejected" | "withdrawn";

export interface Notification {
  _id: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasMore: boolean;
  };
}

export interface JobFilters {
  q?: string;
  category?: string;
  type?: string;
  workMode?: string;
  experienceLevel?: string;
  city?: string;
  country?: string;
  minSalary?: number;
  maxSalary?: number;
  skills?: string;
  page?: number;
  limit?: number;
  sort?: string;
}
