# GradPath AI — Chat Area Logo Watermark Spec

## Overview

Replace the static placeholder text `"Ask GradPath AI about your academic strategy..."` background with the **GradPath AI logo as a centered watermark**. The logo fades out the moment the user begins typing or sends a message, and returns when the chat is empty (new chat / cleared session).

---

## Behaviour Rules

| State | Logo Watermark |
|-------|---------------|
| Chat empty (initial load) | Visible — centered in chat area |
| User clicks "+ New Chat" | Visible — reappears |
| User focuses input but hasn't typed | Visible |
| User types first character | **Fades out (opacity 0)** |
| User sends message | **Gone — does not return** |
| User deletes all typed text (back to empty input) | Reappears |
| Messages exist in chat history | **Gone** |

---

## File Changes

### 1. Chat area component (wherever the placeholder / empty state lives)

Locate the component that renders the chat messages area — likely one of:
- `components/chat/ChatArea.tsx`
- `components/home/ChatWindow.tsx`
- `app/(home)/page.tsx`

Add the logo watermark as a **positioned element behind the Quick Starts card**:

```tsx
"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

// Inside your chat area component:

export default function ChatArea() {
  const [inputValue, setInputValue] = useState("");
  const [hasMessages, setHasMessages] = useState(false);

  // Logo is visible only when: no messages AND input is empty
  const showLogo = !hasMessages && inputValue.trim() === "";

  return (
    <div className="chat-area-wrapper">

      {/* Logo watermark */}
      <div
        className="chat-logo-watermark"
        aria-hidden="true"
        style={{
          opacity: showLogo ? 1 : 0,
          pointerEvents: "none",
          transition: "opacity 0.35s ease",
        }}
      >
        <Image
          src="/your-logo.png"       // your existing GradPath AI logo asset
          alt=""
          width={180}
          height={180}
          style={{ opacity: 0.07 }} // subtle — adjust between 0.05 and 0.10
          draggable={false}
          priority
        />
      </div>

      {/* Quick starts card (your existing component) */}
      <div className="quick-starts-card">
        {/* your existing Quick Starts content */}
      </div>

      {/* Input bar */}
      <input
        type="text"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        placeholder="Ask anything about your studies..."
        className="chat-input"
      />

    </div>
  );
}
```

---

### 2. If you use a shared input/context state (Zustand, Context API, etc.)

Wire `showLogo` to your existing state instead of local state:

```tsx
// Example with Zustand
const inputValue = useChatStore((s) => s.inputValue);
const messages   = useChatStore((s) => s.messages);

const showLogo = messages.length === 0 && inputValue.trim() === "";
```

---

### 3. CSS to add (`styles/chat.css` or your global stylesheet)

```css
/* Chat area wrapper — needs position: relative */
.chat-area-wrapper {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1;
  overflow: hidden;
}

/* Logo watermark */
.chat-logo-watermark {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 0;
  user-select: none;
  pointer-events: none;
}

/* Make sure Quick Starts and messages sit above the watermark */
.quick-starts-card,
.messages-list,
.chat-input-bar {
  position: relative;
  z-index: 1;
}

/* Respect reduced motion */
@media (prefers-reduced-motion: reduce) {
  .chat-logo-watermark {
    transition: none;
  }
}
```

---

### 4. "+ New Chat" button — reset logic

When the user clicks "+ New Chat", clear messages and input so the logo reappears:

```tsx
function handleNewChat() {
  setMessages([]);      // or your store equivalent
  setInputValue("");    // clear input
  // logo reappears automatically because showLogo recalculates
}
```

---

## Logo Asset Rules — DO NOT change

| Rule | Detail |
|------|--------|
| Source file | Use existing logo PNG/SVG — same file already in the header |
| Background | `transparent` — no white box, no background color added |
| Rendered opacity | `0.07` (7%) — subtle, atmospheric |
| Size | `180x180px` — centered, not scaled beyond this |
| Pointer events | `none` — never clickable or interactive |
| Alt text | Empty string `""` — decorative only, screen readers skip it |

---

## Transition Spec

```
Property : opacity
From     : 1  (logo visible)
To       : 0  (logo hidden)
Duration : 0.35s
Easing   : ease
Trigger  : inputValue.trim() !== "" OR messages.length > 0
```

No scale, no blur, no slide — opacity only. Clean and fast.

---

## Checklist for Developer

- [ ] Identify the component that owns the chat empty state / placeholder area
- [ ] Add `chat-logo-watermark` div with the existing logo asset inside the chat wrapper
- [ ] Set `position: relative` on the chat wrapper so absolute centering works
- [ ] Wire `showLogo` boolean to: `messages.length === 0 && inputValue.trim() === ""`
- [ ] Apply `opacity` + `transition` inline styles driven by `showLogo`
- [ ] Add `z-index: 0` on watermark, `z-index: 1` on all foreground content
- [ ] Verify "+ New Chat" resets both messages and input so logo reappears
- [ ] Test: type a character → logo fades out; delete all text → logo fades back in
- [ ] Test: send a message → logo gone; does not reappear until new chat
- [ ] Confirm logo uses `transparent` background — no white box around it
- [ ] Confirm logo Image opacity is `0.07` — not distracting while reading
