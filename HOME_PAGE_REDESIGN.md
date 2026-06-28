# GradPath AI — Home Page Layout Redesign Spec

## What changes

The current home page has misaligned Quick Start cards inside an opaque container that floats awkwardly in the center. This spec replaces the entire center area with a clean, transparent layout:

- Logo icon watermark centered in the page (fades when user types)
- Input bar + suggestion chips anchored to the bottom center
- Study mode / DeepExplore mode toggle moved to the top-right topbar
- Zero opaque containers — everything sits directly on the dark background

---

## Final layout structure

```
┌─────────────────────────────────────────────────────┐
│  [+ New Chat]              [Study mode] [DeepExplore]│  ← topbar
├─────────────────────────────────────────────────────┤
│                                                      │
│                                                      │
│                    [logo icon]                       │  ← center, fades on type
│                    (watermark)                       │
│                                                      │
│                                                      │
│        [📎  Ask anything about your studies... ✦ ▶] │  ← input bar
│   [Dashboard] [Career] [Copilot] [PYQ] [GPT Lab]    │  ← chips
└─────────────────────────────────────────────────────┘
```

---

## File changes

### 1. Top bar (`components/layout/TopBar.tsx`)

Move the mode toggle out of the chat area into the top bar, right side.

```tsx
"use client";
import { useState } from "react";
import Link from "next/link";

export default function TopBar() {
  const [mode, setMode] = useState<"study" | "deepexplore">("study");

  return (
    <div className="topbar">
      <div className="topbar-left">
        <Link href="/" className="new-chat-btn">
          <span>+</span> New chat
        </Link>
      </div>

      <div className="topbar-right">
        <button
          className={`mode-btn ${mode === "study" ? "active" : ""}`}
          onClick={() => setMode("study")}
        >
          Study mode
        </button>
        <div className="mode-divider" />
        <button
          className={`mode-btn ${mode === "deepexplore" ? "active" : ""}`}
          onClick={() => setMode("deepexplore")}
        >
          DeepExplore mode
        </button>
      </div>
    </div>
  );
}
```

---

### 2. Home page (`app/(home)/page.tsx` or `app/page.tsx`)

Replace the entire current home page center content:

```tsx
"use client";
import { useState } from "react";
import Image from "next/image";

const quickStarts = [
  { label: "Academic dashboard", href: "/dashboard", color: "#f97316" },
  { label: "Career simulator",   href: "/career",    color: "#eab308" },
  { label: "Academic copilot",   href: "/copilot",   color: "#a89af8" },
  { label: "PYQ Hub",            href: "/pyq",       color: "#34d399" },
  { label: "Mini GPT Lab",       href: "/gpt-lab",   color: "#60a5fa" },
];

export default function HomePage() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<string[]>([]);

  const isEmpty = messages.length === 0 && input.trim() === "";

  function handleSend() {
    if (!input.trim()) return;
    setMessages((prev) => [...prev, input.trim()]);
    setInput("");
  }

  return (
    <div className="home-page">

      {/* Logo watermark — center of page, fades when user starts working */}
      <div
        className="home-logo-watermark"
        aria-hidden="true"
        style={{ opacity: isEmpty ? 1 : 0, transition: "opacity 0.35s ease" }}
      >
        {/*
          Use ONLY the icon mark (graduation cap + G symbol) as a
          transparent PNG — NOT the full logo with wordmark and white bg.
          Export as: /public/logo-icon.png  (transparent background)
        */}
        <Image
          src="/logo-icon.png"
          alt=""
          width={160}
          height={160}
          style={{ opacity: 0.1, mixBlendMode: "screen" }}
          draggable={false}
          priority
        />
      </div>

      {/* Bottom zone — input + chips */}
      <div className="home-bottom">
        <div className="home-input-bar">
          <button className="input-icon-btn" aria-label="Attach file">
            {/* paperclip icon */}
          </button>

          <input
            type="text"
            className="home-input"
            placeholder="Ask anything about your studies..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
          />

          <button className="input-icon-btn" aria-label="Suggestions">
            {/* sparkles icon */}
          </button>

          <button
            className="home-send-btn"
            onClick={handleSend}
            aria-label="Send"
          >
            {/* send icon */}
          </button>
        </div>

        <div className="home-chips">
          {quickStarts.map((qs) => (
            <a
              key={qs.href}
              href={qs.href}
              className="home-chip"
            >
              {qs.label}
            </a>
          ))}
        </div>
      </div>

    </div>
  );
}
```

---

### 3. CSS (`styles/home.css`)

```css
/* ── Page shell ── */
.home-page {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

/* ── Logo watermark ── */
.home-logo-watermark {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  pointer-events: none;
  user-select: none;
  z-index: 0;
}

/* ── Bottom zone ── */
.home-bottom {
  position: absolute;
  bottom: 28px;
  left: 0;
  right: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 0 32px;
  z-index: 1;
}

/* ── Input bar ── */
.home-input-bar {
  width: 100%;
  max-width: 620px;
  display: flex;
  align-items: center;
  gap: 10px;
  background: rgba(255, 255, 255, 0.05);
  border: 0.5px solid rgba(255, 255, 255, 0.12);
  border-radius: 14px;
  padding: 11px 14px;
  transition: border-color 0.15s ease;
}

.home-input-bar:focus-within {
  border-color: rgba(255, 255, 255, 0.22);
}

.home-input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  font-size: 13px;
  color: #fff;
  font-family: inherit;
}

.home-input::placeholder {
  color: rgba(255, 255, 255, 0.25);
}

.input-icon-btn {
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
  display: flex;
  align-items: center;
  color: rgba(255, 255, 255, 0.28);
  font-size: 17px;
  transition: color 0.15s;
  flex-shrink: 0;
}

.input-icon-btn:hover {
  color: rgba(255, 255, 255, 0.55);
}

.home-send-btn {
  width: 30px;
  height: 30px;
  background: rgba(124, 111, 247, 0.7);
  border: none;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #fff;
  font-size: 14px;
  flex-shrink: 0;
  transition: background 0.15s;
}

.home-send-btn:hover {
  background: rgba(124, 111, 247, 0.9);
}

/* ── Quick start chips ── */
.home-chips {
  display: flex;
  gap: 7px;
  flex-wrap: wrap;
  justify-content: center;
  max-width: 620px;
}

.home-chip {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.04);
  border: 0.5px solid rgba(255, 255, 255, 0.09);
  cursor: pointer;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
  white-space: nowrap;
  text-decoration: none;
  transition: background 0.2s, border-color 0.2s, color 0.2s;
}

.home-chip:hover {
  background: rgba(124, 111, 247, 0.1);
  border-color: rgba(124, 111, 247, 0.3);
  color: #a89af8;
}

/* ── Top bar ── */
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  border-bottom: 0.5px solid rgba(255, 255, 255, 0.05);
  flex-shrink: 0;
}

.new-chat-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.06);
  border: 0.5px solid rgba(255, 255, 255, 0.1);
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  text-decoration: none;
  transition: background 0.15s;
}

.new-chat-btn:hover {
  background: rgba(255, 255, 255, 0.1);
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.mode-btn {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 13px;
  border-radius: 8px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.35);
  cursor: pointer;
  background: none;
  border: 0.5px solid transparent;
  font-family: inherit;
  transition: all 0.15s;
}

.mode-btn.active {
  background: rgba(124, 111, 247, 0.12);
  border-color: rgba(124, 111, 247, 0.25);
  color: #a89af8;
}

.mode-btn:not(.active):hover {
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.6);
}

.mode-divider {
  width: 0.5px;
  height: 16px;
  background: rgba(255, 255, 255, 0.1);
  margin: 0 2px;
}

/* ── Reduced motion ── */
@media (prefers-reduced-motion: reduce) {
  .home-logo-watermark {
    transition: none;
  }
}
```

---

## Logo watermark rules

| Rule | Value |
|------|-------|
| Asset to use | Icon mark only — NO wordmark, NO white background |
| File | `/public/logo-icon.png` — must have transparent background |
| Size | `160 × 160px` |
| CSS opacity | `0.10` (10%) |
| CSS property | `mix-blend-mode: screen` — burns out any white bg remnants |
| Position | Absolute center of the page (`top: 50%, left: 50%, transform: translate(-50%, -50%)`) |
| Pointer events | `none` — never interactive |
| Alt text | Empty `""` — decorative only |
| Fade trigger | `messages.length === 0 && input.trim() === ""` → visible; else hidden |
| Fade duration | `0.35s ease` opacity transition |

**What to export from your logo:**
Export ONLY the icon part (graduation cap + G mark + circuit lines) as a PNG with a transparent background. Do not include "GradPath AI" text or the tagline. File name: `logo-icon.png`, place in `/public/`.

---

## Mode toggle behaviour

| State | UI |
|-------|----|
| Study mode active | Purple tinted background + border on button |
| DeepExplore active | Same treatment, Study mode goes dim |
| Default on load | Study mode active |

The mode state should be lifted to a context or Zustand store if it affects the AI system prompt or chat behaviour downstream.

---

## Checklist for Developer

- [ ] Move Study / DeepExplore toggle from chat area into `TopBar.tsx` (top-right)
- [ ] Remove the existing opaque `<div>` container wrapping Quick Starts
- [ ] Add `.home-logo-watermark` with `logo-icon.png` (transparent PNG, icon only)
- [ ] Wire watermark opacity: visible when `messages.length === 0 && input.trim() === ""`
- [ ] Replace Quick Start card grid with `.home-chips` pill row
- [ ] Anchor input bar + chips to bottom with `position: absolute; bottom: 28px`
- [ ] Confirm `.home-page` has `position: relative` and `flex: 1` so it fills the remaining height after sidebar + topbar
- [ ] Confirm no background color or border on any wrapper around the chips or input
- [ ] Test: type a character → watermark fades; clear input → watermark returns
- [ ] Test: send a message → watermark stays hidden for the session
- [ ] Test: click "+ New chat" → watermark reappears
- [ ] Export icon-only logo as transparent PNG → `/public/logo-icon.png`
