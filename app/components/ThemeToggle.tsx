"use client";

import React, { useState, useEffect } from "react";
import { Sun, Moon } from "lucide-react";

export default function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    const saved = localStorage.getItem("theme") as "light" | "dark" | null;
    const systemPrefersDark = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initial = saved || (systemPrefersDark ? "dark" : "light");
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);
  }, []);

  const toggle = () => {
    const next = theme === "light" ? "dark" : "light";
    
    // Add temporary transitioning class to enable smooth transition
    document.documentElement.classList.add("theme-transition");
    
    setTheme(next);
    localStorage.setItem("theme", next);
    document.documentElement.setAttribute("data-theme", next);
    
    // Remove the transitioning class after transition completes (300ms)
    setTimeout(() => {
      document.documentElement.classList.remove("theme-transition");
    }, 300);
  };

  if (!mounted) return <div className="theme-toggle-placeholder" />;

  return (
    <button
      onClick={toggle}
      className={`theme-switch ${theme === "dark" ? "theme-switch--dark" : "theme-switch--light"}`}
      aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
      title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
    >
      <div className="theme-switch-track">
        <div className="theme-switch-icon theme-switch-icon--light" aria-hidden="true">
          <Sun size={12} strokeWidth={2.5} />
        </div>
        <div className="theme-switch-icon theme-switch-icon--dark" aria-hidden="true">
          <Moon size={12} strokeWidth={2.5} />
        </div>
        <div className="theme-switch-thumb" aria-hidden="true">
          {theme === "light" ? (
            <Sun size={12} strokeWidth={2.5} className="theme-switch-thumb-sun" />
          ) : (
            <Moon size={12} strokeWidth={2.5} className="theme-switch-thumb-moon" />
          )}
        </div>
      </div>
    </button>
  );
}
