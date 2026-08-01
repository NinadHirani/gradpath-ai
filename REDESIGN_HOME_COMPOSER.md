# Spec: Redesign & Fix Home Composer (Chat Input Bar)

**File(s) touched:** `app/components/ChatPanel.tsx`, `app/globals.css`, `app/layout-shell.css`
**Type:** UI fix + visual redesign, no data/logic changes
**Risk:** Low — pure presentation layer, same props/state, same event handlers

---

## 0. Root cause (read before editing)

The composer isn't actually mis-centered — it's **fighting three competing style sources**, which is what reads as "misaligned":

1. `globals.css` defines `.chat-input-container`, `.chat-input-wrapper`, `.chat-input`, `.send-btn` **twice** — once at line 1418, again at line 1757. The second block wins by cascade order, making the first a dead 60-line block nobody should be editing but might.
2. `layout-shell.css` then overrides both with `!important` (`.home-chat-panel .chat-input-wrapper`, lines 616-622), clobbering the inline Tailwind classes already on the element (`max-w-4xl`, `rounded-full`).
3. Inside the bar, padding is asymmetric: attach button gets `pl-4`, the right-side cluster gets `pr-3` — with three elements (credit pill, decorative sparkle, send button) stacked in that smaller space. That's the actual source of the "lopsided" look, not the container's centering.

**Fix strategy:** stop layering overrides. Give the home composer its own dedicated classes instead of fighting the shared `.chat-input-*` classes used elsewhere in the app.

---

## 1. `app/components/ChatPanel.tsx` — JSX changes

Replace the block from `<div className="chat-input-container">` through the closing `</div>` before `{isWelcomeMessage && (<div className="home-chips">`  (approx. lines 826–892) with:

```tsx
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
        <span>{authData.credits.chat.remaining} left</span>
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
```

Notes on what changed and why:
- **Removed the `Sparkles` icon entirely** — it had no `onClick`, no function, purely decorative clutter next to the send button. If a real "AI suggestions" affordance is wanted later, it should be a proper button with a handler, not a static icon.
- **Removed the inline Tailwind utility soup** (`w-full max-w-4xl mx-auto rounded-full border ...`) from the wrapper — replaced with one class (`composer-bar`) so there's exactly one place controlling its appearance instead of three.
- **Added a `Zap` icon import** from `lucide-react` (already a dependency — see `Send`/`Paperclip` imports at the top of this file) to give the credit pill a real icon instead of a bare number.
- The `home-chips` block right after this is now wrapped by `composer-shell` too — see 1.1.

### 1.1 Wrap the chips in the same container

Immediately after, update the `home-chips` block so it shares the bar's width constraint:

```tsx
{isWelcomeMessage && (
  <div className="composer-shell">
    <div className="home-chips">
      <Link href="/career" className="home-chip">Career Simulator</Link>
      <Link href="/copilot" className="home-chip">Academic Copilot</Link>
      <Link href="/pyq" className="home-chip">PYQ Hub</Link>
      <Link href="/sandbox" className="home-chip">Mini GPT Lab</Link>
    </div>
  </div>
)}
```

Note: the `Dashboard` chip is already gone here per the earlier `REMOVE_DASHBOARD_TEACHER_RECRUITER_MENTOR.md` spec — if that hasn't shipped yet, this diff assumes it has. If it hasn't, drop that line separately; don't block this redesign on it.

### 1.2 Add the `Zap` import

Near the top of `ChatPanel.tsx`, wherever `Send` and `Paperclip` are imported from `lucide-react`:

```tsx
import { Send, Paperclip, Zap } from "lucide-react";
```

(Merge into whatever the existing combined import line already is — don't add a second import statement.)

---

## 2. `app/globals.css` — delete the dead duplicate block

Delete the **first** `.chat-input-container` / `.chat-input-wrapper` / `.chat-input` / `.send-btn` block (lines **1418–1479**). It's fully shadowed by the second definition at line 1757 and is confirmed unused.

Once Section 1's JSX change ships, the **second** block (1757+) becomes dead too — verified via full-codebase search that `ChatPanel.tsx` is the only file referencing these classes, and it's the only consumer of them (no other page or component renders a second chat surface). Delete the second block (lines 1757–1828). Also delete `.new-chat-input-btn` (lines 1830–1850) — confirmed zero usages anywhere in the codebase, unrelated leftover. This is pure cleanup, not a behavior change — just confirming so Antigravity doesn't leave dead blocks behind.

---

## 3. `app/layout-shell.css` — replace the override block with dedicated composer classes

Delete this existing block (lines 604–622):

```css
/* Centered layout for home page inputs and chips */
.home-chat-panel .chat-input-container {
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  background: transparent !important;
  border-top: none !important;
  padding: 1.5rem 1.5rem 2.5rem !important;
  width: 100% !important;
  gap: 0px !important;
}

.home-chat-panel .chat-input-wrapper {
  width: 100% !important;
  max-width: 620px !important;
  background: rgba(255, 255, 255, 0.05) !important;
  border: 0.5px solid rgba(255, 255, 255, 0.12) !important;
  border-radius: 14px !important;
}
```

Replace with:

```css
/* ── Home composer — dedicated classes, no shared-class overrides ── */
.composer-shell {
  width: 100%;
  max-width: 640px;
  margin: 0 auto;
  padding: 0 1.5rem;
}

.composer-shell + .composer-shell {
  margin-top: 14px;
  padding-top: 0;
}

.composer-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  background: rgba(255, 255, 255, 0.045);
  border: 1px solid rgba(124, 111, 247, 0.22);
  border-radius: 18px;
  padding: 6px 6px 6px 8px;
  transition: border-color 0.2s ease, background 0.2s ease;
}

.composer-bar:focus-within {
  border-color: rgba(124, 111, 247, 0.45);
  background: rgba(255, 255, 255, 0.06);
}

.composer-icon-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.04);
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.45);
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.2s ease, color 0.2s ease;
}

.composer-icon-btn:hover {
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.75);
}

.composer-input {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: none;
  outline: none;
  color: rgba(255, 255, 255, 0.92);
  font-size: 14px;
  padding: 0 4px;
}

.composer-input::placeholder {
  color: rgba(255, 255, 255, 0.32);
}

.composer-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.composer-doc-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  flex-shrink: 0;
}

.composer-credit-pill {
  display: flex;
  align-items: center;
  gap: 4px;
  background: rgba(124, 111, 247, 0.12);
  border: 1px solid rgba(124, 111, 247, 0.22);
  border-radius: 999px;
  padding: 5px 10px 5px 8px;
  font-size: 11px;
  color: #a89af8;
  flex-shrink: 0;
  white-space: nowrap;
}

.composer-credit-pill.exhausted {
  background: rgba(226, 75, 74, 0.12);
  border-color: rgba(226, 75, 74, 0.28);
  color: #e88b8a;
}

.composer-send-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--color-primary);
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  cursor: pointer;
  flex-shrink: 0;
  transition: transform 0.15s ease, opacity 0.15s ease;
}

.composer-send-btn:hover:not(:disabled) {
  transform: scale(1.05);
}

.composer-send-btn:disabled {
  background: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.35);
  cursor: not-allowed;
  transform: none;
}
```

The `home-chat-panel` and `home-chips`/`home-chip` rules already in `layout-shell.css` (lines 525–568) are untouched — only the input-bar override block is being replaced.

---

## 4. Why these specific choices

- **Symmetric bookends:** both ends of the bar are now 36px circular icon buttons (attach on the left, send on the right) — same size, same shape, same distance from the edge. That's what makes it read as centered and balanced, not the container math.
- **Credit pill restyled as a badge, not a progress sliver:** bolt icon + count, tinted with the same purple used for hover states elsewhere (`home-chip:hover`, `.mode-btn.active`) so it feels like part of the same design system instead of a bolted-on debug widget. Turns red-tinted (`.exhausted`) when credits hit 0 — a real status signal instead of an ambiguous gray bar.
- **One shared `composer-shell` wrapper** for both the bar and the chip row means their edges always line up, at any viewport width, without two separate max-width values to keep in sync.
- **No `!important` anywhere in the new CSS.** Dedicated classes (`composer-*`) don't collide with the regular chat view's `.chat-input-*` classes, so there's nothing to override in the first place.

---

## 5. Testing checklist

- [ ] Home page (`/`) composer renders centered, bar and chip row share the same left/right edges
- [ ] Attach button, credit pill, and send button all have consistent 36px height / circular shape where applicable
- [ ] Typing in the field still sends on Enter, still disables while `isLoading`
- [ ] Credit pill shows correct remaining count and switches to red tint at 0 remaining
- [ ] Document upload badge still appears/toggles the doc list when files are attached
- [ ] Regular (non-home) chat view — the one still using `.chat-input-wrapper`/`.chat-input`/`.send-btn` — is visually unchanged (confirms the duplicate-block deletion in `globals.css` didn't affect it)
- [ ] No `Sparkles` import left unused in `ChatPanel.tsx` after removal (delete the import if nothing else in the file uses it — check first, it may be used elsewhere in the file)
- [ ] Mobile width (<480px): bar doesn't overflow, chips wrap cleanly, `composer-shell` padding keeps 1.5rem breathing room on both sides
