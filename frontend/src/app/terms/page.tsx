import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";

export const metadata = { title: "Terms of Service" };

const SECTIONS = [
  {
    heading: "1. Accepting these terms",
    body: "By creating an account or using NexJork, you agree to these Terms of Service. If you're using NexJork on behalf of a company, you're agreeing on that company's behalf.",
  },
  {
    heading: "2. Accounts",
    body: "You're responsible for keeping your account credentials secure and for all activity under your account. You must provide accurate information when registering as a job seeker or employer.",
  },
  {
    heading: "3. Job postings",
    body: "Employers are responsible for the accuracy of their job listings and company information. Job posts must comply with applicable employment laws and may not be discriminatory, misleading, or fraudulent. NexJork reserves the right to remove any listing that violates these terms.",
  },
  {
    heading: "4. Applications",
    body: "Job seekers are responsible for the accuracy of their profile, resume, and application materials. Submitting an application shares that information with the relevant employer.",
  },
  {
    heading: "5. Paid plans",
    body: "Employers may subscribe to a paid plan for additional features. Subscriptions are billed as described at checkout and can be managed or cancelled from your account.",
  },
  {
    heading: "6. Termination",
    body: "We may suspend or terminate accounts that violate these terms, misuse the platform, or engage in fraudulent activity.",
  },
  {
    heading: "7. Changes to these terms",
    body: "We may update these terms from time to time. Continued use of NexJork after changes take effect constitutes acceptance of the updated terms.",
  },
  {
    heading: "8. Contact",
    body: "Questions about these terms? Reach out via our Contact page.",
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-gray-950">
      <Navbar />
      <main className="flex-1 max-w-3xl mx-auto px-4 py-16">
        <h1 className="text-3xl font-bold mb-2">Terms of Service</h1>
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