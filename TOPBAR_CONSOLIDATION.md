# GradPath AI — Single Topbar Consolidation Spec

## Problem

The current chat page has **two stacked topbars**:
- Top bar 1: `+ New Chat`, `Past Chats`, `Sign In`, theme toggle
- Top bar 2 (sub-header): Mode icon, mode name + description, `Mentor`, `New Chat` (again), `Past Chats` (again)

This creates visual noise, duplicate buttons, and wasted vertical space.

## Goal

Collapse everything into **one single topbar** — exactly like the reference image (Image 1):

```
┌─────────────────────────────────────────────────────────────────────────┐
│ [+ New Chat]  [Past Chats]     [mode icon] Mode Name · description      │
│                                            [Mentor] [theme] [Sign In]   │
└─────────────────────────────────────────────────────────────────────────┘
```

One bar. No sub-header. No duplicate buttons.

---

## Reference layout breakdown (Image 1)

| Zone | Contents |
|------|----------|
| Left | `+ New Chat` pill, `Past Chats` pill |
| Center-left | Mode icon + mode name + short description |
| Right | `Mentor` button, theme toggle, `Sign In` |

---

## File changes

### 1. Delete the sub-header component entirely

Find and **delete** (or comment out) the secondary topbar component. It is likely one of:
- `components/chat/ChatSubHeader.tsx`
- `components/chat/ModeHeader.tsx`
- `components/layout/ChatTopBar.tsx`
- Any `<div>` with class names like `chat-subheader`, `mode-header`, `secondary-bar`

Remove its import and usage from the chat page layout.

---

### 2. Update `TopBar.tsx` (or equivalent)

Replace the current topbar with this single unified bar:

```tsx
"use client";

import Link from "next/link";
import { useMode } from "@/context/ModeContext"; // your existing mode context/store

const modeConfig = {
  study: {
    icon: "📚",
    name: "Study mode",
    description: "Quick intuition and understanding of concepts",
  },
  deepexplore: {
    icon: "🌐",
    name: "DeepExplore",
    description: "Dive deep into academic research and complex topics",
  },
};

export default function TopBar() {
  const { mode } = useMode(); // "study" | "deepexplore"
  const current = modeConfig[mode];

  return (
    <header className="topbar">

      {/* LEFT — actions */}
      <div className="topbar-left">
        <Link href="/" className="topbar-btn topbar-btn-primary">
          <span>+</span> New Chat
        </Link>
        <Link href="/chats" className="topbar-btn">
          📋 Past Chats
        </Link>
      </div>

      {/* CENTER — active mode indicator */}
      <div className="topbar-mode">
        <span className="topbar-mode-icon" aria-hidden="true">
          {current.icon}
        </span>
        <div className="topbar-mode-text">
          <span className="topbar-mode-name">{current.name}</span>
          <span className="topbar-mode-desc">{current.description}</span>
        </div>
      </div>

      {/* RIGHT — controls */}
      <div className="topbar-right">
        <button className="topbar-btn topbar-btn-mentor">
          🎓 Mentor
        </button>
        <ThemeToggle />   {/* your existing theme toggle component */}
        <Link href="/sign-in" className="topbar-btn">
          Sign In
        </Link>
      </div>

    </header>
  );
}
```

---

### 3. Mode toggle placement

Per the home page redesign spec (already generated this session), the **Study mode / DeepExplore mode toggle** lives in the topbar right on the **home page only** as two text buttons.

On the **chat page**, the active mode is shown in the **center of the topbar** as a read-only indicator (icon + name + description) — the user already selected the mode before entering the chat.

If you want the mode to be switchable mid-chat, add a small chevron `›` next to the mode name and open a dropdown on click:

```tsx
{/* Optional: switchable mode mid-chat */}
<button className="topbar-mode topbar-mode-clickable" onClick={openModeDropdown}>
  <span>{current.icon}</span>
  <div className="topbar-mode-text">
    <span className="topbar-mode-name">{current.name}</span>
    <span className="topbar-mode-desc">{current.description}</span>
  </div>
  <i className="ti ti-chevron-down" style={{ fontSize: 12, color: "rgba(255,255,255,0.3)" }} />
</button>
```

---

### 4. CSS (`styles/topbar.css`)

```css
/* ── Single topbar ── */
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 20px;
  height: 56px;
  border-bottom: 0.5px solid rgba(255, 255, 255, 0.06);
  background: #0f0f11;
  flex-shrink: 0;
  gap: 12px;
  z-index: 40;
  position: relative;
}

/* ── Left zone ── */
.topbar-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

/* ── Generic topbar button ── */
.topbar-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.06);
  border: 0.5px solid rgba(255, 255, 255, 0.1);
  font-size: 12px;
  font-weight: 400;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  text-decoration: none;
  white-space: nowrap;
  font-family: inherit;
  transition: background 0.15s, color 0.15s;
}

.topbar-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.85);
}

/* Primary variant — "+ New Chat" */
.topbar-btn-primary {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.14);
  color: rgba(255, 255, 255, 0.8);
}

/* Mentor button */
.topbar-btn-mentor {
  background: rgba(234, 179, 8, 0.08);
  border-color: rgba(234, 179, 8, 0.2);
  color: rgba(234, 179, 8, 0.8);
}

.topbar-btn-mentor:hover {
  background: rgba(234, 179, 8, 0.14);
  color: #eab308;
}

/* ── Center — mode indicator ── */
.topbar-mode {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  justify-content: center;
  min-width: 0;
}

.topbar-mode-clickable {
  background: none;
  border: none;
  cursor: pointer;
  font-family: inherit;
  padding: 6px 10px;
  border-radius: 8px;
  transition: background 0.15s;
}

.topbar-mode-clickable:hover {
  background: rgba(255, 255, 255, 0.05);
}

.topbar-mode-icon {
  font-size: 18px;
  flex-shrink: 0;
}

.topbar-mode-text {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
}

.topbar-mode-name {
  font-size: 13px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.85);
  white-space: nowrap;
}

.topbar-mode-desc {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 280px;
}

/* ── Right zone ── */
.topbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

/* ── Remove second topbar / sub-header entirely ── */
.chat-subheader,
.mode-header,
.secondary-bar,
.chat-sub-topbar {
  display: none !important; /* nuke it */
}
```

---

## Layout tree after change

```
<AppShell>
  <Sidebar />                    ← collapsible icon sidebar (see SIDEBAR_IMPLEMENTATION.md)
  <div class="main-content">
    <TopBar />                   ← ONE topbar only, 56px height
    <ChatArea />                 ← fills remaining height
  </div>
</AppShell>
```

The `<ChatArea />` must use `flex: 1; min-height: 0; overflow-y: auto` so it fills exactly the space below the single topbar.

---

## Consistency with rest of session specs

| Spec file | How it connects |
|-----------|----------------|
| `SIDEBAR_IMPLEMENTATION.md` | Sidebar sits left; topbar sits in the right column above chat |
| `HOME_PAGE_REDESIGN.md` | Home page topbar shows mode toggle buttons (right side); chat page topbar shows active mode indicator (center) |
| `CHAT_LOGO_WATERMARK.md` | Watermark lives inside `<ChatArea />`, unaffected by this topbar change |
| `PRICING_PAGE_REDESIGN.md` | Pricing page reuses the same `<TopBar />` with no mode indicator shown |

---

## Checklist for Developer

- [ ] Find and delete the secondary sub-header component and its imports
- [ ] Update `TopBar.tsx` to include: New Chat (left), Past Chats (left), mode indicator (center), Mentor + theme toggle + Sign In (right)
- [ ] Remove duplicate `New Chat` and `Past Chats` buttons that were in the sub-header
- [ ] Confirm topbar height is `56px` — hardcode it, don't let it grow
- [ ] Confirm `<ChatArea />` has `flex: 1; min-height: 0; overflow-y: auto` so it fills below topbar correctly
- [ ] Mode indicator center: shows icon + name + one-line description from the active mode
- [ ] On home page: topbar right shows Study mode / DeepExplore toggle buttons (per `HOME_PAGE_REDESIGN.md`)
- [ ] On chat page: topbar center shows active mode as read-only indicator (or clickable if mid-chat switching is needed)
- [ ] Mentor button: amber/yellow tint to stand out from other actions
- [ ] Test at 1280px, 1440px widths — mode description should truncate with ellipsis before overlapping right zone
- [ ] Confirm topbar `z-index: 40` sits above chat content but below any modals (`z-index: 50+`)
