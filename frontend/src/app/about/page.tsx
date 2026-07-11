import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { Target, Users, Zap } from "lucide-react";

export const metadata = { title: "About" };

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-gray-950">
      <Navbar />
      <main className="flex-1 max-w-3xl mx-auto px-4 py-16">
        <h1 className="text-3xl font-bold mb-4">About NexJork</h1>
        <p className="text-gray-500 leading-relaxed mb-10">
          NexJork connects talented professionals with the best companies. We built it to make
          finding — and hiring for — remote, hybrid, and onsite roles in tech, design, marketing,
          and beyond faster and more transparent for everyone involved.
        </p>

        <div className="grid sm:grid-cols-3 gap-6 mb-10">
          <div className="card">
            <Target size={20} className="text-brand-600 mb-3" />
            <h3 className="font-semibold text-sm mb-1">Our mission</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Make the job search and hiring process simpler, faster, and fairer.
            </p>
          </div>
          <div className="card">
            <Users size={20} className="text-brand-600 mb-3" />
            <h3 className="font-semibold text-sm mb-1">For everyone</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Whether you're hiring your first employee or your hundredth, NexJork scales with you.
            </p>
          </div>
          <div className="card">
            <Zap size={20} className="text-brand-600 mb-3" />
            <h3 className="font-semibold text-sm mb-1">Built for speed</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              Post a job or apply to one in minutes, not hours.
            </p>
          </div>
        </div>

        <p className="text-sm text-gray-400">
          Have questions? <a href="/contact" className="text-brand-600 hover:underline">Get in touch</a>.
        </p>
      </main>
      <Footer />
    </div>
  );
}