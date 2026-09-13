"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import ThemeToggle from "./ThemeToggle";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import { 
  Plus, 
  History, 
  BookOpen, 
  Globe, 
  Trash2, 
  Home, 
  ChevronRight, 
  Sparkles,
  User
} from "lucide-react";

interface ChatSession {
  id: string;
  title: string;
  mode: string;
  createdAt: string;
  updatedAt: string;
}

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
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"study" | "deepExplore">("study");
  const [chatActive, setChatActive] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [pastChats, setPastChats] = useState<ChatSession[]>([]);
  const [showPastChats, setShowPastChats] = useState(false);
  const [showAllChats, setShowAllChats] = useState(false);

  const pathname = usePathname();
  const router = useRouter();
  const dropdownRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    const saved = localStorage.getItem("chat_mode") as "study" | "deepExplore";
    if (saved) {
      setMode(saved);
    }
  }, []);

  useEffect(() => {
    const handleActiveChange = (e: Event) => {
      setChatActive((e as CustomEvent).detail);
    };
    const handleSessionChange = (e: Event) => {
      const newSessionId = (e as CustomEvent).detail;
      setActiveSessionId(newSessionId);
      if (newSessionId) {
        fetchPastChats();
      }
    };
    const handleModeChangeExternally = (e: Event) => {
      const newMode = (e as CustomEvent).detail as "study" | "deepExplore";
      setMode(newMode);
    };

    window.addEventListener("chat_active_change", handleActiveChange);
    window.addEventListener("chat_session_change", handleSessionChange);
    window.addEventListener("chat_mode_change", handleModeChangeExternally);

    return () => {
      window.removeEventListener("chat_active_change", handleActiveChange);
      window.removeEventListener("chat_session_change", handleSessionChange);
      window.removeEventListener("chat_mode_change", handleModeChangeExternally);
    };
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    if (!showPastChats) return;
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowPastChats(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showPastChats]);

  const handleModeChange = (newMode: "study" | "deepExplore") => {
    setMode(newMode);
    localStorage.setItem("chat_mode", newMode);
    window.dispatchEvent(new CustomEvent("chat_mode_change", { detail: newMode }));
  };

  const fetchPastChats = async () => {
    try {
      const response = await fetch(`/api/chat/sessions?limit=100`);
      const data = await response.json();
      if (data.success && data.sessions) {
        setPastChats(data.sessions);
      }
    } catch (error) {
      console.error("[TopBar] Error fetching past chats:", error);
    }
  };

  const handleNewChat = () => {
    if (pathname === "/") {
      window.dispatchEvent(new CustomEvent("chat_action_new_chat"));
    } else {
      router.push("/");
    }
  };

  const handleSessionSelect = (sessionId: string) => {
    setShowPastChats(false);
    if (pathname === "/") {
      window.dispatchEvent(new CustomEvent("chat_action_load_chat", { detail: sessionId }));
    } else {
      router.push(`/?session=${encodeURIComponent(sessionId)}`);
    }
  };

  const handleDeleteSession = async (e: React.MouseEvent, targetSessionId: string) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this conversation?")) return;

    try {
      const response = await fetch(
        `/api/chat/sessions?sessionId=${encodeURIComponent(targetSessionId)}`,
        { method: "DELETE" }
      );
      const data = await response.json();
      if (data.success) {
        setPastChats((prev) => prev.filter((s) => s.id !== targetSessionId));
        if (activeSessionId === targetSessionId) {
          window.dispatchEvent(new CustomEvent("chat_action_new_chat"));
        }
      }
    } catch (error) {
      console.error("[TopBar] Error deleting session:", error);
    }
  };

  const formatChatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    } catch {
      return "";
    }
  };

  const isChatPage = pathname === "/" && chatActive;
  const isHomePage = pathname === "/" && !chatActive;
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
      {/* LEFT — route-aware actions or breadcrumb */}
      <div className="topbar-left">
        {pathname === "/" ? (
          <>
            <button className="topbar-btn topbar-btn-primary" onClick={handleNewChat}>
              <Plus size={14} />
              <span className="hidden sm:inline">New Chat</span>
              <span className="sm:hidden">New</span>
            </button>
            <div className="past-chats-dropdown" ref={dropdownRef}>
              <button
                className="topbar-btn"
                onClick={() => {
                  setShowPastChats(!showPastChats);
                  if (!showPastChats) {
                    fetchPastChats();
                  }
                }}
              >
                <History size={14} />
                <span className="hidden sm:inline">Past Chats</span>
                <span className="sm:hidden">Chats</span>
              </button>
              {showPastChats && (
                <div className="past-chats-menu" style={{ left: 0, right: "auto" }}>
                  <div className="past-chats-header">
                    <span>Your Chats</span>
                  </div>
                  <div className="past-chats-list">
                    {pastChats.length === 0 ? (
                      <div className="no-chats">No past chats yet</div>
                    ) : (
                      <>
                        {(showAllChats ? pastChats : pastChats.slice(0, 3)).map((chat) => (
                          <div
                            key={chat.id}
                            className={`past-chat-item ${activeSessionId === chat.id ? "active" : ""}`}
                            onClick={() => handleSessionSelect(chat.id)}
                          >
                            <span className="past-chat-icon">
                              {chat.mode === "deepExplore" ? <Globe size={14} /> : <BookOpen size={14} />}
                            </span>
                            <div className="past-chat-info">
                              <span className="past-chat-title">{chat.title}</span>
                              <span className="past-chat-date">{formatChatDate(chat.updatedAt)}</span>
                            </div>
                            <button
                              className="past-chat-delete-btn"
                              title="Delete this conversation"
                              onClick={(e) => handleDeleteSession(e, chat.id)}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ))}
                        {pastChats.length > 3 && (
                          <button
                            className="show-more-btn"
                            onClick={() => setShowAllChats(!showAllChats)}
                            style={{
                              width: "100%",
                              textAlign: "center",
                              padding: "8px",
                              fontSize: "11px",
                              color: "var(--color-muted)",
                              background: "none",
                              border: "none",
                              cursor: "pointer",
                            }}
                          >
                            {showAllChats ? "Show less" : `Show more (${pastChats.length - 3} more)`}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          /* Breadcrumb on non-home pages */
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

      {/* CENTER — active mode indicator for chat */}
      {isChatPage && (
        <div className="topbar-mode">
          <span className="topbar-mode-icon" aria-hidden="true">
            {mode === "deepExplore" ? <Globe size={16} /> : <BookOpen size={16} />}
          </span>
          <div className="topbar-mode-text">
            <span className="topbar-mode-name">
              {mode === "deepExplore" ? "DeepExplore" : "Study mode"}
            </span>
            <span className="topbar-mode-desc">
              {mode === "deepExplore"
                ? "Academic research and complex conceptual analysis"
                : "Fast intuition and syllabus breakdown"}
            </span>
          </div>
        </div>
      )}

      {/* RIGHT — controls */}
      <div className="topbar-right">
        {isHomePage && (
          <>
            <button
              className={`mode-btn ${mode === "study" ? "active" : ""}`}
              onClick={() => handleModeChange("study")}
            >
              <span className="hidden sm:inline">Study mode</span>
              <span className="sm:hidden">Study</span>
            </button>
            <div className="mode-divider" />
            <button
              className={`mode-btn ${mode === "deepExplore" ? "active" : ""}`}
              onClick={() => handleModeChange("deepExplore")}
            >
              <span className="hidden sm:inline">DeepExplore mode</span>
              <span className="sm:hidden">Deep</span>
            </button>
            <div className="mode-divider" style={{ marginRight: "8px" }} />
          </>
        )}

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

        <ThemeToggle />

        {!loading && (
          user ? (
            <div 
              className="flex items-center justify-center w-8 h-8 rounded-full border border-[var(--color-hairline)] bg-[var(--color-surface-card)] text-xs font-semibold text-[var(--color-primary)]"
              title={user.email}
            >
              {user.email?.[0]?.toUpperCase() || <User size={14} />}
            </div>
          ) : (
            <Link 
              href="/auth/login" 
              className="flex items-center justify-center px-3 py-1.5 sm:px-4 sm:py-1.5 rounded-lg bg-[var(--color-primary)] text-white font-medium text-xs sm:text-sm hover:bg-[var(--color-primary-active)] transition-colors whitespace-nowrap shadow-none"
            >
              Log in
            </Link>
          )
        )}
      </div>
    </header>
  );
}

