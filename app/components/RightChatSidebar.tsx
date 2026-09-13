"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { 
  Plus, 
  Search, 
  Trash2, 
  Globe, 
  BookOpen, 
  PanelRightClose, 
  MessageSquare, 
  Clock,
  X
} from "lucide-react";

interface ChatSession {
  id: string;
  title: string;
  mode: string;
  createdAt: string;
  updatedAt: string;
}

export default function RightChatSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isOpen, setIsOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pastChats, setPastChats] = useState<ChatSession[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Initialize from URL or local storage
  useEffect(() => {
    const sessionFromUrl = searchParams?.get("session");
    if (sessionFromUrl) {
      setActiveSessionId(sessionFromUrl);
    }

    const savedState = localStorage.getItem("gradpath_right_sidebar_open");
    if (savedState !== null) {
      setIsOpen(savedState === "true");
    } else {
      if (typeof window !== "undefined" && window.innerWidth < 1280) {
        setIsOpen(false);
      }
    }
  }, [searchParams]);

  const fetchPastChats = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/chat/sessions?limit=100");
      const data = await response.json();
      if (data.success && data.sessions) {
        setPastChats(data.sessions);
      }
    } catch (error) {
      console.error("[RightChatSidebar] Error fetching past chats:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPastChats();
  }, [fetchPastChats]);

  // Event listeners for chat actions and external sidebar toggle
  useEffect(() => {
    const handleSessionChange = (e: Event) => {
      const newSessionId = (e as CustomEvent).detail;
      setActiveSessionId(newSessionId);
      fetchPastChats();
    };

    const handleToggle = () => {
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        setMobileOpen((prev) => !prev);
      } else {
        setIsOpen((prev) => {
          const next = !prev;
          localStorage.setItem("gradpath_right_sidebar_open", String(next));
          return next;
        });
      }
    };

    window.addEventListener("chat_session_change", handleSessionChange);
    window.addEventListener("toggle_right_sidebar", handleToggle);

    return () => {
      window.removeEventListener("chat_session_change", handleSessionChange);
      window.removeEventListener("toggle_right_sidebar", handleToggle);
    };
  }, [fetchPastChats]);

  const handleToggleDesktop = () => {
    setIsOpen((prev) => {
      const next = !prev;
      localStorage.setItem("gradpath_right_sidebar_open", String(next));
      return next;
    });
  };

  const handleNewChat = () => {
    setActiveSessionId(null);
    setMobileOpen(false);
    if (pathname === "/") {
      window.dispatchEvent(new CustomEvent("chat_action_new_chat"));
    } else {
      router.push("/");
    }
  };

  const handleSessionSelect = (sessionId: string) => {
    setActiveSessionId(sessionId);
    setMobileOpen(false);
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
          setActiveSessionId(null);
          window.dispatchEvent(new CustomEvent("chat_action_new_chat"));
        }
      }
    } catch (error) {
      console.error("[RightChatSidebar] Error deleting session:", error);
    }
  };

  const formatChatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      const now = new Date();
      const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 3600 * 24));
      
      if (diffDays === 0) return "Today";
      if (diffDays === 1) return "Yesterday";
      if (diffDays < 7) return `${diffDays}d ago`;
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    } catch {
      return "";
    }
  };

  // Filter and group sessions
  const filteredChats = useMemo(() => {
    if (!searchQuery.trim()) return pastChats;
    const q = searchQuery.toLowerCase();
    return pastChats.filter((c) => c.title.toLowerCase().includes(q));
  }, [pastChats, searchQuery]);

  const groupedChats = useMemo(() => {
    const groups: { [key: string]: ChatSession[] } = {
      Today: [],
      Yesterday: [],
      "Previous 7 Days": [],
      Older: [],
    };

    const now = new Date();

    filteredChats.forEach((chat) => {
      const chatDate = new Date(chat.updatedAt || chat.createdAt);
      const diffMs = now.getTime() - chatDate.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);

      if (diffHours < 24 && now.getDate() === chatDate.getDate()) {
        groups.Today.push(chat);
      } else if (diffHours < 48) {
        groups.Yesterday.push(chat);
      } else if (diffHours < 168) {
        groups["Previous 7 Days"].push(chat);
      } else {
        groups.Older.push(chat);
      }
    });

    return groups;
  }, [filteredChats]);

  return (
    <>
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="right-sidebar-overlay"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main Right Sidebar Shell */}
      <aside
        className={`right-sidebar-shell ${isOpen ? "open" : "collapsed"} ${
          mobileOpen ? "mobile-open" : ""
        }`}
        aria-label="Chat history sidebar"
      >
        {/* Header */}
        <div className="right-sidebar-header">
          <div className="right-sidebar-title-area">
            <MessageSquare size={16} className="text-[var(--color-primary)]" />
            <span className="right-sidebar-title">Conversations</span>
            {pastChats.length > 0 && (
              <span className="right-sidebar-count">{pastChats.length}</span>
            )}
          </div>
          
          <div className="flex items-center gap-1">
            {/* Close button for mobile */}
            <button
              className="right-sidebar-icon-btn lg:hidden"
              onClick={() => setMobileOpen(false)}
              title="Close history"
              type="button"
            >
              <X size={15} />
            </button>
            {/* Collapse button for desktop */}
            <button
              className="right-sidebar-icon-btn hidden lg:flex"
              onClick={handleToggleDesktop}
              title={isOpen ? "Collapse history" : "Expand history"}
              type="button"
            >
              <PanelRightClose size={16} />
            </button>
          </div>
        </div>

        {/* Primary Action Button: New Chat */}
        <div className="right-sidebar-action-wrap">
          <button
            className="right-sidebar-new-btn"
            onClick={handleNewChat}
            title="Start a new conversation"
            type="button"
          >
            <Plus size={16} />
            <span>New Chat</span>
          </button>
        </div>

        {/* Search / Filter Input */}
        {pastChats.length > 3 && (
          <div className="right-sidebar-search-wrap">
            <Search size={13} className="search-icon" />
            <input
              type="text"
              className="right-sidebar-search-input"
              placeholder="Search chats..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                className="search-clear-btn"
                onClick={() => setSearchQuery("")}
                type="button"
              >
                <X size={12} />
              </button>
            )}
          </div>
        )}

        {/* Chats List Area */}
        <div className="right-sidebar-list">
          {isLoading && pastChats.length === 0 ? (
            <div className="right-sidebar-loading">
              <div className="loading-spinner-sm" />
              <span>Loading history...</span>
            </div>
          ) : filteredChats.length === 0 ? (
            <div className="right-sidebar-empty">
              <Clock size={24} className="text-[var(--color-muted)] mb-2 opacity-60" />
              <p className="empty-title">
                {searchQuery ? "No matching chats" : "No chats yet"}
              </p>
              <p className="empty-desc">
                {searchQuery
                  ? "Try a different search query"
                  : "Start a new conversation to see your history here"}
              </p>
            </div>
          ) : (
            Object.entries(groupedChats).map(([groupTitle, chats]) => {
              if (chats.length === 0) return null;
              return (
                <div key={groupTitle} className="right-sidebar-group">
                  <div className="right-sidebar-group-label">{groupTitle}</div>
                  <div className="right-sidebar-group-items">
                    {chats.map((chat) => {
                      const isActive = activeSessionId === chat.id;
                      return (
                        <div
                          key={chat.id}
                          className={`right-chat-item ${isActive ? "active" : ""}`}
                          onClick={() => handleSessionSelect(chat.id)}
                          role="button"
                          tabIndex={0}
                        >
                          <span className="right-chat-icon">
                            {chat.mode === "deepExplore" ? (
                              <Globe size={14} />
                            ) : (
                              <BookOpen size={14} />
                            )}
                          </span>

                          <div className="right-chat-content">
                            <span className="right-chat-title" title={chat.title}>
                              {chat.title || "Untitled Conversation"}
                            </span>
                            <span className="right-chat-date">
                              {formatChatDate(chat.updatedAt || chat.createdAt)}
                            </span>
                          </div>

                          <button
                            className="right-chat-delete-btn"
                            title="Delete conversation"
                            onClick={(e) => handleDeleteSession(e, chat.id)}
                            type="button"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}
