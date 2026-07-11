import Link from "next/link";

export default function Footer() {
  const links = {
    "For job seekers": [
      { label: "Browse jobs", href: "/jobs" },
      { label: "Companies", href: "/companies" },
      { label: "Create profile", href: "/auth/register?role=jobseeker" },
    ],
    "For employers": [
      { label: "Post a job", href: "/employer/post-job" },
      { label: "Pricing", href: "/pricing" },
      { label: "Create company", href: "/auth/register?role=employer" },
    ],
    "Company": [
      { label: "About", href: "/about" },
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
      { label: "Contact", href: "/contact" },
    ],
  };

  return (
    <footer className="bg-gray-950 text-gray-400 mt-auto">
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div>
            <Link href="/" className="text-xl font-bold text-white block mb-3">NexJork</Link>
            <p className="text-sm text-gray-500 leading-relaxed">
              The modern job board connecting talent with opportunity.
            </p>
          </div>
          {Object.entries(links).map(([section, items]) => (
            <div key={section}>
              <h4 className="text-sm font-semibold text-gray-300 mb-3">{section}</h4>
              <ul className="space-y-2">
                {items.map(item => (
                  <li key={item.href}>
                    <Link href={item.href} className="text-sm text-gray-500 hover:text-gray-300 transition-colors">{item.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-gray-800 mt-10 pt-6 flex flex-col md:flex-row justify-between items-center gap-2 text-xs text-gray-600">
          <span>© {new Date().getFullYear()} NexJork. All rights reserved.</span>
          <span>Built with Next.js · Node.js · MongoDB</span>
        </div>
      </div>
    </footer>
  );
}
