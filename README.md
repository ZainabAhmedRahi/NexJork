# NexJork — Job Board SaaS Platform

A full-stack, production-ready job board platform built with **Next.js 14**, **Node.js/Express**, and **MongoDB Atlas**. Designed to compete with LinkedIn Jobs, Indeed, and Glassdoor.

---

## 🚀 Tech Stack

### Frontend
| Tech | Purpose |
|------|---------|
| Next.js 14 (App Router) | SSR, SSG, routing, SEO |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| Zustand | Auth & UI state |
| React Query (@tanstack) | Server state, caching |
| React Hook Form + Zod | Forms & validation |
| Socket.io client | Real-time notifications |
| Sonner | Toast notifications |

### Backend
| Tech | Purpose |
|------|---------|
| Node.js + Express | REST API server |
| MongoDB Atlas + Mongoose | Database & ODM |
| JWT + Passport.js | Auth & Google OAuth |
| bcryptjs | Password hashing |
| Zod | Request validation |
| Cloudinary | File storage (avatars, logos, resumes) |
| Nodemailer + Resend | Email service |
| Socket.io | Real-time events |
| BullMQ + Redis | Background jobs & queuing |
| Morgan + Winston | HTTP & app-level logging |
| Swagger | API documentation |
| Helmet, CORS, rate-limit | Security |
| Groq API (Llama 3.3, free tier) | AI resume match scoring & feedback |

---

## 📁 Project Structure

```
nexjork/
├── backend/
│   ├── src/
│   │   ├── app.js              # Entry point
│   │   ├── config/             # DB, Redis, Cloudinary, Socket, Passport
│   │   ├── controllers/        # auth, job, company, application, admin, ai
│   │   ├── middleware/         # auth, error, validate, morgan
│   │   ├── models/             # User, Job, Company, Application, Notification
│   │   ├── routes/             # All API routes
│   │   ├── services/           # email, notification, activityLog, ai (Groq)
│   │   ├── validators/         # Zod schemas
│   │   ├── jobs/               # BullMQ workers & producers
│   │   └── docs/               # Swagger setup
│   ├── tests/
│   │   ├── unit/               # Validator tests
│   │   └── integration/        # API tests (Supertest)
│   ├── .env.example
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── app/                # Next.js App Router pages
    │   │   ├── page.tsx        # Homepage
    │   │   ├── jobs/           # Job listing & detail
    │   │   ├── auth/           # Login, register, forgot-password, callback
    │   │   ├── dashboard/      # Job seeker dashboard
    │   │   ├── employer/       # Employer dashboard, post job, applicants
    │   │   ├── profile/        # User profile
    │   │   └── admin/          # Admin panel
    │   ├── components/         # Navbar, Footer, JobCard, etc.
    │   ├── hooks/              # useJobs, useSocket, useNotifications
    │   ├── lib/                # Axios client
    │   ├── store/              # Zustand auth store
    │   └── types/              # TypeScript interfaces
    ├── .env.local.example
    └── package.json
```

---

## ⚙️ Setup

### 1. Clone & install

```bash
# Backend
cd nexjork/backend
npm install

# Frontend
cd nexjork/frontend
npm install
```

### 2. Configure environment

```bash
# Backend
cp .env.example .env
# Fill in: MONGODB_URI, JWT_SECRET, CLOUDINARY_*, RESEND_API_KEY, GOOGLE_CLIENT_ID/SECRET
# Fill in: GROQ_API_KEY (free, no card — https://console.groq.com/keys) for the AI features

# Frontend
cp .env.local.example .env.local
# Fill in: NEXT_PUBLIC_API_URL
```

### 3. Run

```bash
# Backend (dev)
cd backend && npm run dev        # http://localhost:5000

# Frontend (dev)
cd frontend && npm run dev       # http://localhost:3000

# API Docs
open http://localhost:5000/api-docs
```

---

## 🧪 Testing

```bash
cd backend
npm test                 # All tests
npm run test:coverage    # With coverage report
```

---

## 👥 User Roles

| Role | Capabilities |
|------|-------------|
| **Job seeker** | Register, build profile, upload resume, search jobs, save jobs, apply, track applications |
| **Employer** | Create company, post jobs (free: 5/month, pro: unlimited), manage applicants, update statuses, invite teammates (admin/recruiter roles) |
| **Admin** | Approve/reject jobs & companies, manage users, feature jobs, view analytics |

---

## ✨ Key Features

- ✅ JWT + Google OAuth authentication
- ✅ Role-based access control (3 roles)
- ✅ Password hashing with bcrypt (12 rounds)
- ✅ Email verification + password reset
- ✅ Full-text job search + 8 filter types + pagination
- ✅ File uploads to Cloudinary (avatar, logo, PDF resume)
- ✅ Real-time notifications via Socket.io
- ✅ Background email/expiry jobs via BullMQ + Redis
- ✅ Redis caching for job listings
- ✅ Swagger API documentation
- ✅ Morgan HTTP logs + Winston app logs
- ✅ Free/Pro subscription model
- ✅ Team/workspace support — invite teammates by email, admin/recruiter roles, plan-based seat limits
- ✅ Admin moderation panel
- ✅ AI resume ↔ job match scoring + AI resume feedback (Groq, free tier)
- ✅ SSR + SSG with Next.js 14 App Router
- ✅ Jest + Supertest unit & integration tests

---

## 🚀 Deployment (free tier)

No paid infrastructure needed for a demo deployment:

| Piece | Where | Notes |
|---|---|---|
| Database | [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) free M0 cluster | Already the target of `MONGODB_URI` |
| Redis | [Upstash](https://upstash.com) free Redis | Caching + BullMQ still work; app runs fine even if Redis is unreachable (caching just no-ops) |
| Backend | [Render](https://render.com) free Web Service | Point it at `backend/`, build `npm install`, start `npm start`, add the same env vars as `.env` |
| Frontend | [Vercel](https://vercel.com) free | Point it at `frontend/`, set `NEXT_PUBLIC_API_URL` to the Render backend URL |
| File storage | Cloudinary free tier | Already integrated |
| Email | Resend free tier | Already integrated |
| AI | Groq free tier | Already integrated |

Notes:
- Render's free web services spin down after inactivity — first request after idle takes ~30–50s. Fine for a portfolio/demo link, not for production traffic.
- Set `CLIENT_URL` (backend) to your deployed frontend URL, and `NEXT_PUBLIC_API_URL` (frontend) to your deployed backend's `/api` URL, so CORS and OAuth callbacks line up.
- `docker-compose.yml` is also available for running everything locally or on any container host (Railway, Fly.io, a VPS, etc.) if you'd rather not use Render/Vercel.

---

## 🌐 API Endpoints (highlights)

```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/google
GET    /api/jobs?q=&category=&workMode=&type=&page=
GET    /api/jobs/:slug
POST   /api/jobs                         [employer]
POST   /api/applications/job/:jobId      [jobseeker]
GET    /api/applications/my              [jobseeker]
GET    /api/applications/job/:jobId      [employer]
PATCH  /api/applications/:id/status      [employer]
GET    /api/companies
POST   /api/companies                    [employer]
GET    /api/companies/:id/team           [employer/admin — owner or team admin]
POST   /api/companies/:id/invites        [employer/admin] — invite a teammate by email
POST   /api/companies/invites/:token/accept [any authenticated user whose email matches]
GET    /api/admin/stats                  [admin]
PATCH  /api/admin/jobs/:id/approve       [admin]
PATCH  /api/admin/companies/:id/approve  [admin]
POST   /api/ai/job-match/:jobId          [jobseeker] — AI match score for a job vs. your resume
POST   /api/ai/resume-feedback           [jobseeker] — general AI resume review
```

Full docs: `http://localhost:5000/api-docs`
