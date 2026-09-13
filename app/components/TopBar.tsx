"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Home, 
  ChevronRight, 
  Sparkles,
  PanelRightClose,
  Bot
} from "lucide-react";

const getBreadcrumbs = (path: string) => {
  if (path.startsWith("/case-studies")) return { section: "Resources", page: "Case Studies" };
  if (path.startsWith("/faq")) return { section: "Resources", page: "FAQ" };
  if (path.startsWith("/pricing")) return { section: "Resources", page: "Pricing" };
  if (path.startsWith("/about")) return { section: "Resources", page: "About Us" };
  if (path.startsWith("/contact")) return { section: "Resources", page: "Contact Support" };
  if (path.startsWith("/privacy-policy")) return { section: "Resources", page: "Privacy Policy" };
  if (path.startsWith("/terms")) return { section: "Resources", page: "Terms & Conditions" };
  if (path.startsWith("/copilot")) return { section: "Workspace", page: "Academic Copilot" };
  if (path.startsWith("/career")) return { section: "Workspace", page: "Career Simulator" };
  if (path.startsWith("/pyq")) return { section: "Workspace", page: "PYQ Hub" };
  if (path.startsWith("/sandbox")) return { section: "Workspace", page: "Mini GPT Lab" };
  if (path.startsWith("/auth/login")) return { section: "Account", page: "Sign In" };
  if (path.startsWith("/auth/register")) return { section: "Account", page: "Create Account" };
  if (path.startsWith("/settings")) return { section: "Account", page: "Settings" };
  return { section: "Platform", page: path.replace(/^\//, "").replace(/-/g, " ") };
};

export default function TopBar() {
  const pathname = usePathname();

  const handleToggleRightSidebar = () => {
    window.dispatchEvent(new CustomEvent("toggle_right_sidebar"));
  };

  const breadcrumb = pathname !== "/" ? getBreadcrumbs(pathname) : null;
  const isResourcePage = pathname.startsWith("/case-studies") || 
                         pathname.startsWith("/faq") || 
                         pathname.startsWith("/pricing") || 
                         pathname.startsWith("/about") || 
                         pathname.startsWith("/contact") || 
                         pathname.startsWith("/privacy-policy") || 
                         pathname.startsWith("/terms");

  return (
    <header className="topbar">
      {/* LEFT — route-aware breadcrumb */}
      <div className="topbar-left">
        {pathname === "/" ? (
          <div className="topbar-breadcrumb">
            <Link href="/" className="topbar-breadcrumb-link" title="Home">
              <Bot size={15} className="text-[var(--color-primary)]" />
              <span className="font-semibold text-[var(--color-ink)]">GradPath AI</span>
            </Link>
            <ChevronRight size={12} className="topbar-breadcrumb-sep" />
            <span className="topbar-breadcrumb-current">AI Study Companion</span>
          </div>
        ) : (
          breadcrumb && (
            <nav aria-label="Breadcrumb" className="topbar-breadcrumb">
              <Link href="/" className="topbar-breadcrumb-link" title="Return to Home">
                <Home size={14} />
                <span className="hidden sm:inline">Home</span>
              </Link>
              <ChevronRight size={12} className="topbar-breadcrumb-sep" />
              <span className="hidden sm:inline" style={{ color: "var(--color-muted)" }}>
                {breadcrumb.section}
              </span>
              <ChevronRight size={12} className="hidden sm:inline topbar-breadcrumb-sep" />
              <span className="topbar-breadcrumb-current">
                {breadcrumb.page}
              </span>
            </nav>
          )
        )}
      </div>

      {/* RIGHT — actions & history sidebar trigger */}
      <div className="topbar-right">
        {/* Secondary Launch Copilot CTA on resource pages */}
        {isResourcePage && (
          <Link
            href="/copilot"
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface-card)] text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-all whitespace-nowrap"
          >
            <Sparkles size={13} className="text-[var(--color-primary)]" />
            <span>Launch Copilot</span>
          </Link>
        )}

        {/* Collapse / Expand Right Sidebar toggle */}
        <button
          className="topbar-collapse-btn"
          onClick={handleToggleRightSidebar}
          title="Toggle Sidebar"
          aria-label="Toggle Sidebar"
          type="button"
        >
          <PanelRightClose size={16} />
        </button>
      </div>
    </header>
  );
}
