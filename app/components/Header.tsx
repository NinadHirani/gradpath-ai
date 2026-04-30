"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "./ThemeToggle";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: "" },
  { href: "/dashboard", label: "Dashboard", icon: "📈" },
  { href: "/career", label: "Career", icon: "💼" },
  { href: "/pyq", label: "Past Papers", icon: "📋" },
  { href: "/pyq-analysis", label: "PYQ Patterns", icon: "📊" },
  { href: "/copilot", label: "Academic Copilot", icon: "🎓", special: "copilot" },
  { href: "/sandbox", label: "Mini GPT Lab", icon: "🧪", special: "sandbox" },
  { href: "/teacher/dashboard", label: "For Teachers", icon: "👨‍🏫" },
  { href: "/pricing", label: "Pricing", icon: "💎" },
  { href: "/about", label: "About", icon: "" },
];

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const menuRef = useRef<HTMLDivElement>(null);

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
        </nav>
      </div>
    </header>
  );
}
