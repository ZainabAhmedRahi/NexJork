"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Bell, ChevronDown, LogOut, Settings, User,
  Briefcase, LayoutDashboard, Menu, X, Building2,
  PlusCircle, Users, CheckCircle, Sun, Moon, History
} from "lucide-react";
import { useState, Suspense, useEffect } from "react";
import { useTheme } from "next-themes";
import { useAuthStore } from "@/store/auth.store";
import { useNotifications } from "@/hooks";

export default function Navbar() {
  return (
    <Suspense fallback={<nav className="sticky top-0 z-40 h-16 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800" />}>
      <NavbarContent />
    </Suspense>
  );
}

function NavbarContent() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, logout } = useAuthStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { data: notifData } = useNotifications();
  const unreadCount = notifData?.unreadCount ?? 0;
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Role-based home link
  const homeHref = !isAuthenticated
    ? "/"
    : user?.role === "admin"
    ? "/admin"
    : user?.role === "employer"
    ? "/employer/dashboard"
    : "/dashboard";

  // Role-based nav links
  const navLinks = !isAuthenticated || user?.role === "jobseeker"
    ? [
        { href: "/jobs",      label: "Find Jobs" },
        { href: "/companies", label: "Companies" },
      ]
    : user?.role === "employer"
    ? [
        { href: "/employer/post-job",   label: "Post a Job",  icon: PlusCircle },
        { href: "/employer/company",    label: "Company",     icon: Building2 },
        { href: "/employer/team",       label: "Team",        icon: Users },
      ]
    : user?.role === "admin"
    ? [
        { href: "/admin",              label: "Dashboard",         icon: LayoutDashboard },
        { href: "/admin?tab=jobs",     label: "Pending Jobs",      icon: CheckCircle },
        { href: "/admin?tab=companies",label: "Pending Companies",  icon: Building2 },
        { href: "/admin?tab=users",    label: "Users",             icon: Users },
        { href: "/admin?tab=activity", label: "Activity",         icon: History },
      ]
    : [];

  // Dropdown menu links
  const dropdownLinks = !isAuthenticated ? [] :
    user?.role === "jobseeker" ? [
      { href: "/dashboard",        icon: LayoutDashboard, label: "Dashboard" },
      { href: "/profile",          icon: User,            label: "Profile" },
      { href: "/dashboard/saved",  icon: Briefcase,       label: "Saved Jobs" },
    ] :
    user?.role === "employer" ? [
      { href: "/employer/dashboard", icon: LayoutDashboard, label: "Dashboard" },
      { href: "/profile",            icon: User,            label: "Profile" },
      { href: "/employer/company",   icon: Building2,       label: "Company" },
      { href: "/employer/team",      icon: Users,           label: "Team" },
    ] :
    user?.role === "admin" ? [
      { href: "/admin",   icon: Settings, label: "Admin Panel" },
      { href: "/profile", icon: User,     label: "Profile" },
    ] : [];

  const handleLogout = () => {
    logout();
    setProfileOpen(false);
    router.push("/auth/login");
  };

  return (
    <nav className="sticky top-0 z-50 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-4">
      <div className="max-w-6xl mx-auto flex items-center h-14 gap-6">

        {/* Logo */}
        <Link href={homeHref} className="text-lg font-bold text-brand-600 shrink-0">
          NexJork
        </Link>

        {/* Desktop nav links — role based */}
        <div className="hidden md:flex items-center gap-1 flex-1">
          {navLinks.map(link => {
            const [linkPath, linkQuery] = link.href.split("?");
            const linkTab = new URLSearchParams(linkQuery ?? "").get("tab");
            const currentTab = searchParams.get("tab");
            const isActive = (pathname === linkPath || pathname.startsWith(linkPath + "/")) && linkTab === currentTab;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "text-brand-600 bg-brand-50 dark:bg-brand-900/20"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800"
                }`}>
                {"icon" in link && link.icon && <link.icon size={14} />}
                {link.label}
              </Link>
            );
          })}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {/* Dark mode toggle */}
          <button
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            aria-label="Toggle dark mode"
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors">
            {mounted && resolvedTheme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {isAuthenticated && user ? (
            <>
              {/* Notifications */}
              <Link
                href="/dashboard/notifications"
                className="relative p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors">
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-0.5">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Link>

              {/* Profile dropdown */}
              <div className="relative">
                <button
                  onClick={() => setProfileOpen(o => !o)}
                  className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.name} className="w-7 h-7 rounded-full object-cover" />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 flex items-center justify-center text-xs font-bold">
                      {user.name[0].toUpperCase()}
                    </div>
                  )}
                  <span className="text-sm font-medium hidden md:block max-w-[120px] truncate">{user.name}</span>
                  <ChevronDown size={14} className="text-gray-400 hidden md:block" />
                </button>

                {profileOpen && (
                  <div
                    onClick={() => setProfileOpen(false)}
                    className="absolute right-0 top-10 w-52 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg py-1 z-50">
                    {/* User info */}
                    <div className="px-3 py-2 border-b border-gray-100 dark:border-gray-800">
                      <p className="text-sm font-medium truncate">{user.name}</p>
                      <p className="text-xs text-gray-400 truncate">{user.email}</p>
                      <span className={`text-[10px] font-medium capitalize px-1.5 py-0.5 rounded-full mt-1 inline-block ${
                        user.role === "admin"
                          ? "bg-red-50 text-red-600 dark:bg-red-900/20"
                          : user.role === "employer"
                          ? "bg-plum-50 text-plum-600 dark:bg-plum-900/20"
                          : "bg-brand-50 text-brand-600 dark:bg-brand-900/20"
                      }`}>
                        {user.role}
                      </span>
                    </div>

                    {/* Role-based dropdown links */}
                    {dropdownLinks.map(({ href, icon: Icon, label }) => (
                      <Link
                        key={href}
                        href={href}
                        className="flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800">
                        <Icon size={15} />{label}
                      </Link>
                    ))}

                    <div className="border-t border-gray-100 dark:border-gray-800 mt-1 pt-1">
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-2.5 px-3 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 w-full">
                        <LogOut size={15} />Sign out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/auth/login" className="btn-secondary text-sm py-1.5 px-3 hidden md:flex">Sign in</Link>
              <Link href="/auth/register" className="btn-primary text-sm py-1.5 px-3">Get started</Link>
            </>
          )}

          {/* Mobile toggle */}
          <button
            onClick={() => setMenuOpen(o => !o)}
            className="md:hidden p-2 text-gray-500 hover:bg-gray-100 rounded-lg">
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden py-3 border-t border-gray-100 dark:border-gray-800 space-y-1">
          {navLinks.map(link => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className="block px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg">
              {link.label}
            </Link>
          ))}
          {isAuthenticated ? (
            <button
              onClick={handleLogout}
              className="block w-full text-left px-3 py-2 text-sm text-red-500 hover:bg-red-50 rounded-lg">
              Sign out
            </button>
          ) : (
            <>
              <Link href="/auth/login" onClick={() => setMenuOpen(false)} className="block px-3 py-2 text-sm text-gray-700 dark:text-gray-300">Sign in</Link>
              <Link href="/auth/register" onClick={() => setMenuOpen(false)} className="block px-3 py-2 text-sm font-medium text-brand-600">Get started</Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}