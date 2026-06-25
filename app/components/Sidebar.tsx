"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import ThemeToggle from "./ThemeToggle";
import { LogOut, User } from "lucide-react";

// ── Nav items — match the GradPath sidebar exactly ──────────────────────────
const NAV_ITEMS = [
  { href: "/", label: "Home", icon: "🏠" },
  { href: "/dashboard", label: "Academic Dashboard", icon: "📈" },
  { href: "/career", label: "Career Simulator", icon: "💼" },
  { href: "/pyq", label: "PYQ Hub", icon: "📋" },
  { href: "/copilot", label: "Academic Copilot", icon: "🎓" },
  { href: "/sandbox", label: "Mini GPT Lab", icon: "🧪" },
  { href: "/teacher/dashboard", label: "For Teachers", icon: "👨‍🏫" },
  { href: "/recruiter", label: "For Recruiters", icon: "🔍" },
  { href: "/pricing", label: "Pricing", icon: "💎" },
  { href: "/about", label: "About", icon: "ℹ️" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    ["onboarding_deferred", "onboarding_step", "onboarding_data", "onboarding_done"]
      .forEach((k) => localStorage.removeItem(k));
    document.cookie = "onboarding_deferred=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
    router.push("/auth/login");
    router.refresh();
  };

  return (
    <>
      {/* ── Mobile hamburger button (shows only on small screens) ── */}
      <button
        className="sidebar-hamburger"
        onClick={() => setMobileOpen(true)}
        aria-label="Open menu"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      {/* ── Mobile overlay ── */}
      {mobileOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── The sidebar itself ── */}
      <aside className={`gradpath-sidebar ${mobileOpen ? "sidebar-open" : ""}`}>

        {/* Logo */}
        <div className="sidebar-logo">
          <span className="sidebar-logo-icon">🧠</span>
          <div className="sidebar-logo-text">
            <strong>GradPath</strong>{" "}
            <span className="text-accent">AI</span>
          </div>
        </div>

        {/* Nav */}
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-nav-item ${pathname === item.href ||
                  (item.href !== "/" && pathname.startsWith(item.href))
                  ? "sidebar-nav-item--active"
                  : ""
                }`}
              onClick={() => setMobileOpen(false)}
            >
              <span className="sidebar-nav-icon">{item.icon}</span>
              <span className="sidebar-nav-label">{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* Bottom actions */}
        <div className="sidebar-footer">
          <ThemeToggle />

          {!loading && (
            user ? (
              <button onClick={handleSignOut} className="sidebar-auth-btn">
                <LogOut size={14} />
                Sign Out
              </button>
            ) : (
              <Link href="/auth/login" className="sidebar-auth-btn sidebar-auth-btn--primary" onClick={() => setMobileOpen(false)}>
                <User size={14} />
                Sign In
              </Link>
            )
          )}

          {/* Avatar / profile shortcut */}
          <div className="sidebar-avatar">
            <span>{user?.email?.[0]?.toUpperCase() || "N"}</span>
          </div>
        </div>
      </aside>
    </>
  );
}
