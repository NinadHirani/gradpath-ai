"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";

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
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    ["onboarding_deferred", "onboarding_step", "onboarding_data", "onboarding_done"]
      .forEach((k) => localStorage.removeItem(k));
    document.cookie = "onboarding_deferred=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
    router.push("/auth/login");
    router.refresh();
  };

  const navItems = [
    { href: "/", label: "Home", icon: "home" },
    { href: "/dashboard", label: "Academic Dashboard", icon: "chart-bar" },
    { href: "/career", label: "Career Simulator", icon: "briefcase" },
    { href: "/pyq", label: "PYQ Hub", icon: "file-text" },
    { href: "/copilot", label: "Academic Copilot", icon: "robot" },
    { href: "/sandbox", label: "Mini GPT Lab", icon: "cpu" },
  ];

  const userItems = [
    { href: "/teacher/dashboard", label: "For Teachers", icon: "school" },
    { href: "/recruiter", label: "For Recruiters", icon: "users" },
  ];

  const bottomItems = [
    { href: "/pricing", label: "Pricing", icon: "credit-card" },
    { href: "/about", label: "About", icon: "info-circle", badge: "1" },
  ];

  const isItemActive = (href: string) => {
    return pathname === href || (href !== "/" && pathname.startsWith(href));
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

      {/* ── Collapsible sidebar ── */}
      <aside className={`sidebar-shell group ${mobileOpen ? "sidebar-open" : ""}`}>
        {/* ── Logo ── keep existing logo, just wrap it */}
        <div className="sidebar-logo">
          <svg className="logo-icon flex-shrink-0 w-8 h-8 text-[var(--color-primary)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            {/* Graduation Cap */}
            <path d="M2 10 L12 5 L22 10 L12 15 Z" fill="currentColor" fillOpacity="0.1" />
            <path d="M6 12 v4 c0 1.5 3 2.5 6 2.5 s6-1 6-2.5 v-4" />
            <path d="M20 10 v4" />
            {/* Path winding downwards */}
            <path d="M12 15 c-1.5 1.5-1.5 3 0 4.5 c1.5 1.5 1.5 3 0 4.5" />
          </svg>
          {/* Logo wordmark — hidden when collapsed */}
          <span className="logo-wordmark">
            <strong>GradPath</strong> <span className="text-[var(--color-primary)]">AI</span>
          </span>
        </div>

        {/* ── Primary nav ── */}
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <SidebarItem
              key={item.href}
              {...item}
              active={isItemActive(item.href)}
              onClick={() => setMobileOpen(false)}
            />
          ))}
        </nav>

        {/* ── Section: Users ── */}
        <div className="sidebar-section-label">Users</div>
        <nav className="sidebar-nav">
          {userItems.map((item) => (
            <SidebarItem
              key={item.href}
              {...item}
              active={isItemActive(item.href)}
              onClick={() => setMobileOpen(false)}
            />
          ))}
        </nav>

        {/* ── Bottom items ── */}
        <div className="sidebar-divider" />
        <nav className="sidebar-nav">
          {bottomItems.map((item) => (
            <SidebarItem
              key={item.href}
              {...item}
              active={isItemActive(item.href)}
              onClick={() => setMobileOpen(false)}
            />
          ))}
        </nav>

        {/* ── Profile slot ── */}
        <div className="sidebar-bottom">
          <div className="sidebar-profile-container">
            <div className="sidebar-profile-details">
              <div className="sidebar-avatar">
                <span>{user?.email?.[0]?.toUpperCase() || "N"}</span>
              </div>
              <span className="sidebar-profile-name">
                {user?.email?.split("@")[0] || "Guest"}
              </span>
            </div>
            {!loading && (
              user ? (
                <button
                  onClick={handleSignOut}
                  className="sidebar-profile-action"
                  title="Sign Out"
                >
                  <i className="ti ti-logout" aria-hidden="true" />
                </button>
              ) : (
                <Link
                  href="/auth/login"
                  className="sidebar-profile-action"
                  onClick={() => setMobileOpen(false)}
                  title="Sign In"
                >
                  <i className="ti ti-user" aria-hidden="true" />
                </Link>
              )
            )}
          </div>
        </div>
      </aside>
    </>
  );
}

function SidebarItem({
  href,
  label,
  icon,
  active,
  badge,
  onClick,
}: {
  href: string;
  label: string;
  icon: string;
  active: boolean;
  badge?: string;
  onClick?: () => void;
}) {
  return (
    <Link href={href} className={`sidebar-item ${active ? "active" : ""}`} onClick={onClick}>
      <i className={`ti ti-${icon} sidebar-icon`} aria-hidden="true" />
      <span className="sidebar-label">{label}</span>
      {badge && <span className="sidebar-badge">{badge}</span>}
    </Link>
  );
}
