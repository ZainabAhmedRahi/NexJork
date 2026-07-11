import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/layout/Providers";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: { default: "NexJork — Find Your Next Job", template: "%s | NexJork" },
  description: "NexJork connects talented professionals with the best companies. Find remote, hybrid and onsite jobs in tech, design, marketing, and more.",
  keywords: ["jobs", "careers", "hiring", "remote work", "tech jobs"],
  openGraph: {
    title: "NexJork — Find Your Next Job",
    description: "The modern job board for ambitious professionals.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100">
        <Providers>
          {children}
          <Toaster richColors position="top-right" />
        </Providers>
      </body>
    </html>
  );
}
