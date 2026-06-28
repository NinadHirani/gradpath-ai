"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "./ThemeToggle";
import { createBrowserClient } from "@supabase/ssr";
import { User } from "lucide-react";

export default function TopBar() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"study" | "deepExplore">("study");
  const pathname = usePathname();
  const isHomePage = pathname === "/";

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

  useEffect(() => {
    const saved = localStorage.getItem("chat_mode") as "study" | "deepExplore";
    if (saved) {
      setMode(saved);
    }
  }, []);

  const handleModeChange = (newMode: "study" | "deepExplore") => {
    setMode(newMode);
    localStorage.setItem("chat_mode", newMode);
    window.dispatchEvent(new CustomEvent("chat_mode_change", { detail: newMode }));
  };

  return (
    <div className="topbar">
      <div className="topbar-left">
        <button
          className="topbar-new-chat"
          onClick={() => {
            // Navigate to home / reset chat state
            window.location.href = "/";
          }}
        >
          <span>+</span> New Chat
        </button>
      </div>
      <div className="topbar-right">
        {isHomePage && (
          <>
            <button
              className={`mode-btn ${mode === "study" ? "active" : ""}`}
              onClick={() => handleModeChange("study")}
            >
              Study mode
            </button>
            <div className="mode-divider" />
            <button
              className={`mode-btn ${mode === "deepExplore" ? "active" : ""}`}
              onClick={() => handleModeChange("deepExplore")}
            >
              DeepExplore mode
            </button>
            <div className="mode-divider" style={{ marginRight: '8px' }} />
          </>
        )}
        <ThemeToggle />
        {!loading && !user && (
          <Link href="/auth/login" className="topbar-signin">
            <User size={14} />
            Sign In
          </Link>
        )}
      </div>
    </div>
  );
}
