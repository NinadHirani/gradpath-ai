"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import ThemeToggle from "./ThemeToggle";
import { createBrowserClient } from "@supabase/ssr";
import { User } from "lucide-react";

export default function TopBar() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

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
