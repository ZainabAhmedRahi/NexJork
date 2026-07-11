import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

export const metadata = { title: "Privacy Policy" };

const SECTIONS = [
  {
    heading: "Information we collect",
    body: "When you create an account, we collect your name, email address, and role (job seeker or employer). Job seekers may add a resume, skills, and profile details; employers may add company information. We also collect basic usage data, such as pages visited and jobs viewed, to help us improve the product.",
  },
  {
    heading: "How we use your information",
    body: "We use your information to operate NexJork: matching job seekers with relevant roles, letting employers manage applicants, sending you notifications about your applications or job posts, and processing payments for paid plans.",
  },
  {
    heading: "Sharing your information",
    body: "When you apply to a job, your profile and resume are shared with that job's employer. We do not sell your personal data to third parties. We may share data with service providers (such as hosting or payment processors) strictly to operate the platform.",
  },
  {
    heading: "Data retention",
    body: "We retain your account data for as long as your account is active. You can request deletion of your account and associated data at any time by contacting us.",
  },
  {
    heading: "Your choices",
    body: "You can update or delete your profile information at any time from your account settings. You can also withdraw job applications you've submitted.",
  },
  {
    heading: "Contact",
    body: "If you have questions about this policy or how your data is handled, reach out via our Contact page.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-gray-950">
      <Navbar />
      <main className="flex-1 max-w-3xl mx-auto px-4 py-16">
        <h1 className="text-3xl font-bold mb-2">Privacy Policy</h1>
        <p className="text-xs text-gray-400 mb-10">Last updated: July 2026</p>

        <div className="space-y-8">
          {SECTIONS.map(s => (
            <div key={s.heading}>
              <h2 className="font-semibold text-sm mb-2">{s.heading}</h2>
              <p className="text-sm text-gray-500 leading-relaxed">{s.body}</p>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}