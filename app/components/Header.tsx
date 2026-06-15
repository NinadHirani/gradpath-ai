"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import ThemeToggle from "./ThemeToggle";
import { TierBadge, type TierType } from "./TierBadge";
import { createBrowserClient } from "@supabase/ssr";
import { LogOut, User } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: "" },
  { href: "/dashboard", label: "Dashboard", icon: "📈" },
  { href: "/career", label: "Career", icon: "💼" },
  { href: "/pyq", label: "PYQ Hub", icon: "📋" },
  { href: "/copilot", label: "Academic Copilot", icon: "🎓", special: "copilot" },
  { href: "/sandbox", label: "Mini GPT Lab", icon: "🧪", special: "sandbox" },
  { href: "/teacher/dashboard", label: "For Teachers", icon: "👨‍🏫" },
  { href: "/recruiter", label: "For Recruiters", icon: "🔍" },
  { href: "/pricing", label: "Pricing", icon: "💎" },
  { href: "/about", label: "About", icon: "" },
];

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [userTier, setUserTier] = useState<TierType>('free');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
      setIsAnonymous(session?.user?.is_anonymous ?? false);
      setLoading(false);
    };

    checkUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setIsAnonymous(session?.user?.is_anonymous ?? false);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  // Fetch user tier when authenticated
  useEffect(() => {
    if (!user) {
      setUserTier('free');
      return;
    }
    const fetchTier = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUserTier(data.tier || 'free');
          setIsAnonymous(data.isAnonymous || false);
        }
      } catch {
        // Silently fail — tier defaults to free
      }
    };
    fetchTier();
  }, [user]);

  // Close on click outside
  useEffect(() => {
    if (!mobileOpen) return;
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [mobileOpen]);

  // Prevent scroll when menu is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    window.localStorage.removeItem("onboarding_deferred");
    window.localStorage.removeItem("onboarding_step");
    window.localStorage.removeItem("onboarding_data");
    window.localStorage.removeItem("onboarding_done");
    document.cookie = "onboarding_deferred=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
    router.push("/auth/login");
    router.refresh();
  };

  return (
    <header className="header">
      <div className="header-content container-premium">
        <Link href="/" className="logo">
          <span className="logo-icon">🧠</span>
          <span className="logo-text">AI Academic Strategist</span>
        </Link>

        {/* Desktop Nav */}
        <nav className="nav-links nav-desktop">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${
                item.special === "copilot"
                  ? "nav-link-copilot"
                  : item.special === "sandbox"
                    ? "nav-link-sandbox"
                    : ""
              } ${pathname === item.href ? "nav-link-active" : ""}`}
            >
              {item.icon && <span>{item.icon}</span>}
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <ThemeToggle />

          {!loading && (
            <div className="flex items-center gap-4">
              {user ? (
                <div className="flex items-center gap-2">
                  {isAnonymous ? (
                    <span style={{ 
                      fontSize: '0.625rem', fontWeight: 700, padding: '2px 8px', borderRadius: '4px',
                      background: 'var(--color-surface-strong)', color: 'var(--color-muted)',
                      border: '1px solid var(--color-hairline)', textTransform: 'uppercase'
                    }}>
                      Guest Mode
                    </span>
                  ) : (
                    <TierBadge tier={userTier} showUpgrade={true} size="sm" />
                  )}
                  <button
                    onClick={handleSignOut}
                    className="flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-tertiary)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-default)] hover:text-[var(--text-primary)]"
                  >
                    <LogOut size={14} />
                    {isAnonymous ? 'End Session' : 'Sign Out'}
                  </button>
                </div>
              ) : (
                <Link
                  href="/auth/login"
                  className="flex items-center gap-2 rounded-full bg-[var(--accent-blue)] px-4 py-1.5 text-xs font-medium text-white transition hover:brightness-110"
                >
                  <User size={14} />
                  Sign In
                </Link>
              )}
            </div>
          )}

          {/* Mobile Hamburger */}
          <button
            className="mobile-menu-btn"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            <span className={`hamburger-line ${mobileOpen ? "open" : ""}`} />
            <span className={`hamburger-line ${mobileOpen ? "open" : ""}`} />
            <span className={`hamburger-line ${mobileOpen ? "open" : ""}`} />
          </button>
        </div>
      </div>

      {/* Mobile Overlay + Menu */}
      {mobileOpen && <div className="mobile-overlay" onClick={() => setMobileOpen(false)} />}
      <div ref={menuRef} className={`mobile-menu ${mobileOpen ? "mobile-menu-open" : ""}`}>
        <nav className="mobile-nav">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`mobile-nav-link ${pathname === item.href ? "mobile-nav-active" : ""}`}
              onClick={() => setMobileOpen(false)}
            >
              <span className="mobile-nav-icon">{item.icon || "🏠"}</span>
              <span>{item.label}</span>
            </Link>
          ))}
          {!loading && (
            <div className="px-4 py-4 mt-4 border-t border-[var(--border-subtle)]">
              {user ? (
                <button
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium text-[var(--accent-red)] transition hover:bg-[rgba(239,68,68,0.1)]"
                >
                  <LogOut size={18} />
                  Sign Out
                </button>
              ) : (
                <Link
                  href="/auth/login"
                  className="flex w-full items-center gap-3 rounded-[10px] bg-[var(--accent-blue)] px-4 py-3 text-sm font-medium text-white transition hover:brightness-110"
                  onClick={() => setMobileOpen(false)}
                >
                  <User size={18} />
                  Sign In
                </Link>
              )}
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}

