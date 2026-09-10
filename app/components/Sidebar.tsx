"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const supabase = getSupabaseClient();

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, [supabase]);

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
    { href: "/career", label: "Career Simulator", icon: "briefcase" },
    { href: "/pyq", label: "PYQ Hub", icon: "file-text" },
    { href: "/copilot", label: "Academic Copilot", icon: "robot" },
    { href: "/sandbox", label: "Mini GPT Lab", icon: "cpu" },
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
        {/* ── Logo ── */}
        <Link href="/" className="sidebar-logo" aria-label="GradPath AI Home">
          <img
            src="/logo-icon-purple.png"
            alt="GradPath AI"
            className="logo-icon"
          />
          <span className="logo-wordmark">GradPath AI</span>
        </Link>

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
