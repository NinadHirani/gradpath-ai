"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Send, Paperclip, Zap, BookOpen, Globe, ChevronDown } from "lucide-react";
import { RoadmapTree } from "./CopilotWidgets";
import { PromptBlock } from "./PromptWidgets";
import type { RoadmapTopic, TopicExpansion } from "@/lib/copilot-types";
import { deleteDocument } from "@/lib/documents";
import type { ChatMode, UploadedDocument } from "@/lib/types";
import { formatChatDate } from "@/lib/utils";

interface ChatSession {
  id: string;
  title: string;
  mode: string;
  createdAt: string;
  updatedAt: string;
}

interface ChatPanelProps {
  activeMode: ChatMode;
  documents?: UploadedDocument[];
  onRequestUpload?: () => void;
  onClearDocuments?: () => void | Promise<void>;
  onDocumentsChange?: (docs: UploadedDocument[]) => void;
}

interface SourceInfo {
  documentName: string;
  chunkIndex: number;
  score: number;
}

interface ToolResultInfo {
  tool: string;
  label: string;
  emoji: string;
  data?: any;
  error?: string;
}

type TopicExpansionState = TopicExpansion | { loading: true } | { _failed: true };

interface HistoryApiMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  sources?: SourceInfo[];
  hasDocuments?: boolean;
  toolResult?: ToolResultInfo;
  sessionId?: string;
}

interface Section {
  title: string;
  content: string;
  icon: string;
  isSpecial?: boolean;
}

const modeContent = {
  study: {
    title: "Study Mode",
    description: "Your AI study assistant is ready to help",
    placeholder: "Ask anything about your studies...",
    icon: "📚",
    features: ["Flashcard generation", "Quiz creation", "Concept explanations", "Study planning"],
  },
  deepExplore: {
    title: "DeepExplore",
    description: "Dive deep into academic research and complex topics",
    placeholder: "Explore any topic in depth...",
    icon: "🌐",
    features: ["Research synthesis", "Topic deep-dives", "Literature insights", "Advanced concepts"],
  },
};

const sectionIcons: Record<string, string> = {
  "Concept Overview": "💡",
  "Key Principles": "🔑",
  "Related Topics": "🔗",
  "Common Confusions": "⚠️",
  "Practical Applications": "🎯",
  "Exam Relevance": "📝",
  "Introduction": "📖",
};

// Enhanced markdown parser for rendering formatted text
function parseMarkdown(content: string): string {
  let html = content;

  // Mermaid diagrams
  html = html.replace(
    /```mermaid\n?([\s\S]*?)```/g,
    '<pre class="mermaid-diagram"><code class="language-mermaid">$1</code></pre>'
  );

  // Code blocks (with language tag)
  html = html.replace(
    /```(\w*)\n?([\s\S]*?)```/g,
    '<pre><code class="language-$1">$2</code></pre>'
  );

  // Inline code
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

  // Block LaTeX
  html = html.replace(/\$\$([\s\S]*?)\$\$/g, '<div class="latex-block">\\[$1\\]</div>');
  // Inline LaTeX
  html = html.replace(/\$([^$\n]+?)\$/g, '<span class="latex-inline">\\($1\\)</span>');

  // Blockquotes
  html = html.replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>');
  html = html.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');
  html = html.replace(/<\/blockquote>\n<blockquote>/g, '\n');

  // Headers
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');

  // Bold/italic
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>');

  // Markdown tables
  const tableRegex = /(\|.+\|)\n(\|[-:\s|]+\|)\n((?:\|.+\|\n?)+)/g;
  html = html.replace(tableRegex, (match) => {
    const rows = match.trim().split('\n');
    if (rows.length < 2) return match;

    const headerCells = rows[0].split('|').filter(c => c.trim());
    let tableHtml = '<div class="table-wrapper"><table><thead><tr>';
    for (const cell of headerCells) {
      tableHtml += `<th>${cell.trim()}</th>`;
    }
    tableHtml += '</tr></thead><tbody>';
    for (let i = 2; i < rows.length; i++) {
      const cells = rows[i].split('|').filter(c => c.trim());
      if (cells.length === 0) continue;
      tableHtml += '<tr>';
      for (const cell of cells) {
        tableHtml += `<td>${cell.trim()}</td>`;
      }
      tableHtml += '</tr>';
    }
    tableHtml += '</tbody></table></div>';

    return tableHtml;
  });

  // Ordered and unordered lists
  html = html.replace(/^\d+\. (.+)$/gm, '<oli>$1</oli>');
  html = html.replace(/^[•\-\*] (.+)$/gm, '<uli>$1</uli>');

  html = html.replace(/(<uli>[\s\S]*?<\/uli>\n?)+/g, (match) => {
    const items = match.trim().replace(/<uli>(.*?)<\/uli>/g, '<li>$1</li>');
    return `<ul>${items}</ul>`;
  });

  html = html.replace(/(<oli>[\s\S]*?<\/oli>\n?)+/g, (match) => {
    const items = match.trim().replace(/<oli>(.*?)<\/oli>/g, '<li>$1</li>');
    return `<ol>${items}</ol>`;
  });

  // Paragraphs and line breaks
  html = html.replace(/\n\n/g, '</p><p>');
  html = html.replace(/\n/g, '<br/>');
  html = '<p>' + html + '</p>';

  // Clean up wrappers around block elements
  const blockTags = ['h1', 'h2', 'h3', 'pre', 'table', 'ul', 'ol', 'blockquote', 'div'];
  blockTags.forEach((tag) => {
    html = html.replace(new RegExp(`<p>(<${tag}[\\s>])`, 'g'), '$1');
    html = html.replace(new RegExp(`(<\\/${tag}>)<\\/p>`, 'g'), '$1');
  });

  html = html.replace(/<p><\/p>/g, '');
  html = html.replace(/<p><br\/>/g, '<p>');
  html = html.replace(/<br\/><\/p>/g, '</p>');

  return html;
}

// Render markdown formatted response
function MarkdownResponse({ content }: { content: string }) {
  const html = useMemo(() => parseMarkdown(content), [content]);

  return (
    <div
      className="markdown-content"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function isDeepExploreResponse(content: string): boolean {
  const deepExploreSections = [
    "## Concept Overview",
    "## Key Principles",
    "## Related Topics",
    "## Common Confusions",
    "## Practical Applications",
    "## Exam Relevance",
  ];
  return deepExploreSections.some(section => content.includes(section));
}

function parseDeepExploreResponse(content: string): Section[] {
  const sections: Section[] = [];
  const parts = content.split(/(?=## )/g);

  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    const match = trimmed.match(/^##\s*(.+?)(?:\n|$)([\s\S]*)$/);
    if (match) {
      const title = match[1].trim();
      let sectionContent = match[2].trim();
      sectionContent = sectionContent.replace(/^##\s*.+$/gm, '').trim();

      const icon = sectionIcons[title] || "📄";
      const isSpecial = title === "Exam Relevance" || title === "Common Confusions";

      sections.push({ title, content: sectionContent, icon, isSpecial });
    } else if (sections.length === 0 && !trimmed.startsWith("##")) {
      sections.push({ title: "Introduction", content: trimmed, icon: "📖" });
    }
  }

  return sections;
}

function DeepExploreResponse({ content }: { content: string }) {
  const sections = useMemo(() => parseDeepExploreResponse(content), [content]);

  return (
    <div className="deep-explore-response">
      {sections.map((section, index) => (
        <div
          key={index}
          className={`deep-explore-section ${section.isSpecial ? section.title === "Exam Relevance" ? "exam-relevance" : "common-confusions" : ""}`}
        >
          <div className="deep-explore-section-header">
            <span>{section.icon}</span>
            <span>{section.title}</span>
          </div>
          <div
            className="deep-explore-section-content"
            dangerouslySetInnerHTML={{
              __html: parseMarkdown(section.content)
            }}
          />
        </div>
      ))}
    </div>
  );
}

const quickActions = [
  { label: "Build an exam prompt", emoji: "🎯" },
  { label: "Explain this concept", emoji: "💡" },
  { label: "ELI5 this paper", emoji: "👶" },
  { label: "Create a quiz", emoji: "✏️" },
];

export default function ChatPanel({ activeMode, documents = [], onRequestUpload, onClearDocuments, onDocumentsChange }: ChatPanelProps) {
  const searchParams = useSearchParams();
  const initialSessionId = searchParams?.get("session") || null;

  const [currentMode, setCurrentMode] = useState<ChatMode>(activeMode || "study");
  const [showModeMenu, setShowModeMenu] = useState(false);
  const modeDropdownRef = useRef<HTMLDivElement>(null);

  const content = modeContent[currentMode] || modeContent.study;

  useEffect(() => {
    if (activeMode) {
      setCurrentMode(activeMode);
    }
  }, [activeMode]);

  const handleSelectMode = (newMode: ChatMode) => {
    setCurrentMode(newMode);
    setShowModeMenu(false);
    localStorage.setItem("chat_mode", newMode);
    window.dispatchEvent(new CustomEvent("chat_mode_change", { detail: newMode }));
  };

  useEffect(() => {
    if (!showModeMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (modeDropdownRef.current && !modeDropdownRef.current.contains(e.target as Node)) {
        setShowModeMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showModeMenu]);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "welcome",
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showDocList, setShowDocList] = useState(false);
  const [expandedTopics, setExpandedTopics] = useState<Record<string, TopicExpansionState>>({});
  const [authData, setAuthData] = useState<{ tier: string; credits: any; isUnlimited: boolean } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch auth data on mount
  useEffect(() => {
    fetchAuthData();
  }, []);

  // Pre-fill input if redirected from Exam Prompt Builder
  useEffect(() => {
    try {
      const pending = sessionStorage.getItem("gradpath_pending_prompt");
      if (pending) {
        setInputValue(pending);
        sessionStorage.removeItem("gradpath_pending_prompt");
      }
    } catch {
      // Ignore if sessionStorage is blocked
    }
  }, []);

  // Sync session loading from query parameter
  useEffect(() => {
    if (initialSessionId && initialSessionId !== sessionId) {
      handleSessionSelect(initialSessionId);
    }
  }, [initialSessionId]);

  // Dispatch events to sync topbar active and session states
  useEffect(() => {
    const isWelcome = messages.length === 1 && messages[0].id === "welcome";
    window.dispatchEvent(new CustomEvent("chat_active_change", { detail: !isWelcome }));
  }, [messages]);

  useEffect(() => {
    window.dispatchEvent(new CustomEvent("chat_session_change", { detail: sessionId }));
  }, [sessionId]);

  // Listen to TopBar actions
  useEffect(() => {
    const handleNewChat = async () => {
      if (onClearDocuments) await onClearDocuments();
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          content: "welcome",
          timestamp: new Date(),
        },
      ]);
      setSessionId(null);
    };

    const handleLoadChat = (e: Event) => {
      const targetId = (e as CustomEvent).detail;
      handleSessionSelect(targetId);
    };

    window.addEventListener("chat_action_new_chat", handleNewChat);
    window.addEventListener("chat_action_load_chat", handleLoadChat);

    return () => {
      window.removeEventListener("chat_action_new_chat", handleNewChat);
      window.removeEventListener("chat_action_load_chat", handleLoadChat);
    };
  }, [onClearDocuments]);

  const fetchAuthData = async () => {
    try {
      const response = await fetch('/api/auth/me');
      if (response.ok) {
        const data = await response.json();
        if (data.authenticated) {
          setAuthData({ tier: data.tier, credits: data.credits, isUnlimited: data.isUnlimited });
        }
      }
    } catch (e) {
      console.warn('[ChatPanel] Error fetching auth data:', e);
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;

    type RenderMathInElementFn = (
      element: Element,
      options: {
        delimiters: Array<{ left: string; right: string; display: boolean }>;
        throwOnError: boolean;
      }
    ) => void;

    const renderMathInElement = (
      window as Window & { renderMathInElement?: RenderMathInElementFn }
    ).renderMathInElement;

    if (!renderMathInElement) return;

    const contentEl = document.querySelector(".chat-messages");
    if (!contentEl) return;

    renderMathInElement(contentEl, {
      delimiters: [
        { left: "\\(", right: "\\)", display: false },
        { left: "\\[", right: "\\]", display: true },
      ],
      throwOnError: false,
    });
  }, [messages]);

  // Handle selecting a past chat session
  const handleSessionSelect = async (selectedSessionId: string) => {
    // Clear uploaded documents when switching to a past chat
    if (onClearDocuments) await onClearDocuments();

    setSessionId(selectedSessionId);

    // Show loading state
    setMessages([
      {
        id: "loading",
        role: "assistant",
        content: "Loading conversation...",
        timestamp: new Date(),
      },
    ]);

    try {
      const response = await fetch(`/api/chat/history?sessionId=${encodeURIComponent(selectedSessionId)}`);
      const data = await response.json();

      if (data.success && data.messages && data.messages.length > 0) {
        const loadedMessages: Message[] = (data.messages as HistoryApiMessage[]).map((msg) => ({
          id: msg.id,
          role: msg.role as "user" | "assistant",
          content: msg.content,
          timestamp: new Date(msg.createdAt),
        }));

        setMessages(loadedMessages);
      } else {
        setMessages([
          {
            id: "empty",
            role: "assistant",
            content: "This conversation is empty. Start chatting!",
            timestamp: new Date(),
          },
        ]);
      }
    } catch (error) {
      console.error("[ChatPanel] Error loading past session:", error);
      setMessages([
        {
          id: "error",
          role: "assistant",
          content: "Failed to load conversation. Please try again.",
          timestamp: new Date(),
        },
      ]);
    }
  };

  const handleExpandTopic = useCallback(async (topic: RoadmapTopic, subject: string) => {
    const existingExpansion = expandedTopics[topic.id];
    const isLoading =
      Boolean(existingExpansion) &&
      "loading" in existingExpansion &&
      existingExpansion.loading === true;
    if (existingExpansion && !isLoading) return;

    setExpandedTopics((prev) => ({
      ...prev,
      [topic.id]: { loading: true },
    }));

    try {
      const res = await fetch("/api/copilot/expand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          subject: subject,
          university: "",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setExpandedTopics((prev) => ({
          ...prev,
          [topic.id]: data.expansion,
        }));
      } else {
        setExpandedTopics((prev) => ({
          ...prev,
          [topic.id]: { _failed: true },
        }));
      }
    } catch {
      setExpandedTopics((prev) => ({
        ...prev,
        [topic.id]: { _failed: true },
      }));
    }
  }, [expandedTopics]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (preset?: string) => {
    const messageText = preset || inputValue.trim();
    if (!messageText || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: messageText,
      timestamp: new Date(),
    };

    setMessages((prev) => prev.filter(m => m.id !== "welcome"));
    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setIsLoading(true);

    const isELI5 = messageText.toLowerCase().includes("eli5");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: isELI5 ? `ELI5: ${messageText.replace(/eli5/i, "").trim()}` : messageText,
          mode: currentMode,
          useRag: true,
          sessionId: sessionId || undefined
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to get response");
      }

      // Handle streaming response
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      
      let assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: "",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);

      let fullContent = "";

      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const dataStr = line.slice(6).trim();
            if (!dataStr) continue;

            try {
              const data = JSON.parse(dataStr);
              
              if (data.type === "metadata") {
                // Update assistant message with metadata
                assistantMessage = {
                  ...assistantMessage,
                  sessionId: data.sessionId,
                  sources: data.retrieval?.sources,
                  hasDocuments: data.hasDocuments,
                  // Any other metadata
                };
                
                if (data.sessionId && !sessionId) {
                  setSessionId(data.sessionId);
                }
              } else if (data.type === "content") {
                fullContent += data.content;
                setMessages((prev) => {
                  const newMessages = [...prev];
                  const lastMsg = newMessages[newMessages.length - 1];
                  if (lastMsg.role === "assistant") {
                    lastMsg.content = fullContent;
                  }
                  return newMessages;
                });
              }
            } catch (e) {
              // Ignore partial JSON
            }
          }
        }
      }
    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: error instanceof Error ? `Error: ${error.message}` : "Sorry, something went wrong. Please try again.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      // Refresh credits after sending a message
      fetchAuthData();
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const val = inputValue.trim().toLowerCase();
      if (val === "/study") {
        handleSelectMode("study");
        setInputValue("");
        return;
      }
      if (val === "/deep" || val === "/deepexplore") {
        handleSelectMode("deepExplore");
        setInputValue("");
        return;
      }
      handleSendMessage();
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
  };

  const shouldRenderDeepExplore = (msg: Message) => {
    return msg.role === "assistant" && isDeepExploreResponse(msg.content);
  };

  const isWelcomeMessage = messages.length === 1 && messages[0].id === "welcome";
  const showLogo = isWelcomeMessage && inputValue.trim() === "";

  return (
    <div className="chat-panel home-chat-panel">

      {showDocList && (
        <div className="doc-list-panel-overlay" onClick={() => setShowDocList(false)} />
      )}
      {showDocList && (
        <div className="doc-list-panel">
          <h4>Your uploaded documents</h4>
          {documents.length === 0 ? (
            <p>No files uploaded.</p>
          ) : (
            <ul>
              {documents.map((doc) => (
                <li key={doc.id} className="doc-list-item">
                  <span>{doc.name}</span>
                  <button
                    className="doc-list-delete"
                    onClick={async (e) => {
                      e.stopPropagation();
                      try {
                        await deleteDocument(doc.id);
                        const updated = documents.filter((d) => d.id !== doc.id);
                        onDocumentsChange?.(updated);
                      } catch (err) {
                        console.error('delete doc', err);
                      }
                    }}
                  >
                    🗑️
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button onClick={() => setShowDocList(false)} className="close-doc-list">Close</button>
        </div>
      )}
      <div className="chat-messages">
        {isWelcomeMessage ? (
          <div className="welcome-message flex flex-col items-center justify-center flex-1 h-full relative px-4 py-8 select-none">
            {/* Logo watermark */}
            <div
              className="chat-logo-watermark flex justify-center items-center"
              aria-hidden="true"
              style={{
                opacity: showLogo ? 1 : 0,
                pointerEvents: "none",
                transition: "opacity 0.35s ease",
              }}
            >
              <img src="/logo-purple.png" alt="GradPath AI Watermark" className="object-contain" />
            </div>

            {/* Central Ask Text */}
            <h2 className="text-xl sm:text-2xl font-medium text-[var(--color-body)] dark:text-zinc-400 text-center tracking-tight z-10 max-w-xl">
              Ask GradPath AI about your academic strategy...
            </h2>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`message ${message.role === "user" ? "user-message" : "bot-message"} ${shouldRenderDeepExplore(message) ? "deep-explore-mode" : ""}`}
            >
              <div className="message-avatar">
                {message.role === "user" ? "U" : "AI"}
              </div>
              <div className="message-content">
                {message.toolResult && (
                  <div className="tool-result-badge" style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 12px',
                    marginBottom: '8px',
                    borderRadius: '20px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    background: message.toolResult.error
                      ? 'rgba(239, 68, 68, 0.15)'
                      : 'rgba(99, 102, 241, 0.15)',
                    color: message.toolResult.error
                      ? '#f87171'
                      : '#818cf8',
                    border: `1px solid ${message.toolResult.error ? 'rgba(239, 68, 68, 0.3)' : 'rgba(99, 102, 241, 0.3)'}`,
                  }}>
                    <span>{message.toolResult.emoji}</span>
                    <span>{message.toolResult.label}</span>
                  </div>
                )}
                {shouldRenderDeepExplore(message) ? (
                  <DeepExploreResponse content={message.content} />
                ) : (
                  <MarkdownResponse content={message.content} />
                )}

                {/* Rich Tool Widgets */}
                {message.toolResult?.tool === "generate_roadmap" && message.toolResult.data?.roadmap && (
                  <RoadmapTree
                    roadmap={message.toolResult.data.roadmap}
                    expandedTopics={expandedTopics}
                    onExpand={(topic) => handleExpandTopic(topic, message.toolResult?.data?.syllabus?.subject || "Subject")}
                  />
                )}

                {message.toolResult?.tool === "build_exam_prompt" && message.toolResult.data?.prompt && (
                  <PromptBlock
                    prompt={message.toolResult.data.prompt}
                    topic={message.toolResult.data.topic}
                    onUse={(p) => setInputValue(p)}
                  />
                )}

                {/* Source Citations */}
                {message.sources && message.sources.length > 0 && (() => {
                  // group by documentName
                  const groups: Record<string, Array<{ chunkIndex: number; score: number }>> = {};
                  message.sources.forEach(s => {
                    const name = s.documentName.replace(/\s+\(\d+\)/g, '') // remove trailing (1) etc
                      .replace(/\(SPECIAL\)/i, '')
                      .trim();
                    if (!groups[name]) groups[name] = [];
                    // avoid duplicates
                    if (!groups[name].some(c => c.chunkIndex === s.chunkIndex)) {
                      groups[name].push({ chunkIndex: s.chunkIndex, score: s.score });
                    }
                  });
                  const docNames = Object.keys(groups);
                  return (
                    <div className="source-citations">
                      <div className="source-citations-header">
                        <span className="source-icon">📎</span>
                        <span>Sources ({docNames.length})</span>
                      </div>
                      <div className="source-citations-list">
                        {docNames.map((doc, di) => (
                          <div key={di} className="source-citation-group">
                            <div className="source-citation-title">
                              <span className="source-doc-icon">📄</span>
                              <span className="source-doc-name">{doc}</span>
                            </div>
                            <div className="source-citation-items">
                              {groups[doc].map((item, idx2) => (
                                <div key={idx2} className="source-citation-item">
                                  <span className="source-chunk-badge">Section {item.chunkIndex + 1}</span>
                                  <span className="source-score">{(item.score * 100).toFixed(0)}% match</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
                <div className="message-time">{formatTime(message.timestamp)}</div>
              </div>
            </div>
          ))
        )}

        {isLoading && (
          <div className="message bot-message">
            <div className="message-avatar">✨</div>
            <div className="message-content">
              <div className="typing-indicator">
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="composer-shell">
        <div className="composer-bar">
          <button
            className="composer-icon-btn"
            onClick={() => onRequestUpload?.()}
            title="Upload documents for Q&A"
            type="button"
          >
            <Paperclip size={16} />
          </button>

          {documents.length > 0 && (
            <button
              type="button"
              className="composer-doc-badge"
              title={`${documents.filter(d => d.status === "ready").length} document(s) loaded for Q&A`}
              onClick={() => setShowDocList(!showDocList)}
            >
              <span>📚</span>
              <span>{documents.filter(d => d.status === "ready").length}</span>
            </button>
          )}

          {/* Mode Selector in type bar */}
          <div className="composer-mode-wrapper" ref={modeDropdownRef}>
            <button
              type="button"
              className={`composer-mode-btn ${currentMode === "deepExplore" ? "deep-mode" : "study-mode"}`}
              onClick={() => setShowModeMenu(!showModeMenu)}
              title={`Current Mode: ${currentMode === "deepExplore" ? "DeepExplore (Academic Research)" : "Study Mode (Concept Breakdown)"}. Click to switch.`}
            >
              {currentMode === "deepExplore" ? <Globe size={13} /> : <BookOpen size={13} />}
              <span className="hidden sm:inline">
                {currentMode === "deepExplore" ? "DeepExplore" : "Study Mode"}
              </span>
              <ChevronDown size={11} className={`composer-mode-chevron ${showModeMenu ? "rotate-180" : ""}`} />
            </button>

            {showModeMenu && (
              <div className="composer-mode-menu">
                <button
                  type="button"
                  className={`composer-mode-option ${currentMode === "study" ? "active" : ""}`}
                  onClick={() => handleSelectMode("study")}
                >
                  <div className="composer-mode-opt-icon study">
                    <BookOpen size={14} />
                  </div>
                  <div className="composer-mode-meta">
                    <span className="composer-mode-opt-title">Study Mode</span>
                    <span className="composer-mode-opt-desc">Fast intuition & syllabus breakdowns</span>
                  </div>
                  {currentMode === "study" && <span className="composer-mode-check">✓</span>}
                </button>
                <button
                  type="button"
                  className={`composer-mode-option ${currentMode === "deepExplore" ? "active" : ""}`}
                  onClick={() => handleSelectMode("deepExplore")}
                >
                  <div className="composer-mode-opt-icon deep">
                    <Globe size={14} />
                  </div>
                  <div className="composer-mode-meta">
                    <span className="composer-mode-opt-title">DeepExplore</span>
                    <span className="composer-mode-opt-desc">Academic research & deep analysis</span>
                  </div>
                  {currentMode === "deepExplore" && <span className="composer-mode-check">✓</span>}
                </button>
              </div>
            )}
          </div>

          <input
            type="text"
            className="composer-input"
            placeholder={documents && documents.length > 0 ? `Ask about your ${documents.filter(d => d.status === "ready").length} uploaded doc(s)...` : content.placeholder}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyPress}
            disabled={isLoading}
          />

          {authData && !authData.isUnlimited && authData.credits?.chat && (
            <div
              className={`composer-credit-pill ${authData.credits.chat.remaining === 0 ? "exhausted" : ""}`}
              title={`${authData.credits.chat.remaining} chat credits remaining today`}
            >
              <Zap size={12} />
              <span className="hidden sm:inline">{authData.credits.chat.remaining} left</span>
              <span className="sm:hidden">{authData.credits.chat.remaining}</span>
            </div>
          )}

          <button
            className="composer-send-btn"
            onClick={() => handleSendMessage()}
            disabled={isLoading || !inputValue.trim()}
          >
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin block"></span>
            ) : (
              <Send size={16} />
            )}
          </button>
        </div>
      </div>

      {isWelcomeMessage && (
        <div className="composer-shell">
          <div className="home-chips">
            <Link href="/career" className="home-chip">
              Career Simulator
            </Link>
            <Link href="/copilot" className="home-chip">
              Academic Copilot
            </Link>
            <Link href="/pyq" className="home-chip">
              PYQ Hub
            </Link>
            <Link href="/sandbox" className="home-chip">
              Mini GPT Lab
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
