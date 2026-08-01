# Spec: Dock home composer to the bottom of the viewport

## Problem

On the home screen (`/`), the composer (input bar) and the quick-action chip
row (Career Simulator / Academic Copilot / PYQ Hub / Mini GPT Lab) render in
the middle of the screen instead of anchored to the bottom edge, like
Claude's own chat input. There's dead space above and below the composer
that makes the layout feel disconnected.

## Root cause

This is **not** a missing "position: fixed" — the flex chain from the app
shell down to the composer is already correct and viewport-height-aware:

```
.gradpath-main            height: 100vh; display:flex; flex-direction:column   (layout-shell.css:284)
  └─ <main> (page.tsx)     flex-1 min-h-0 overflow-hidden flex flex-col
       └─ .home-chat-panel flex:1 height:100% flex flex-col                    (layout-shell.css:525)
            ├─ .chat-messages       ← should be flex:1 and fill remaining space
            ├─ .composer-shell      ← composer bar
            └─ .composer-shell      ← chip row
```

The actual bug: `app/globals.css` defines a legacy `.chat-messages` rule
(originally written for the old boxed chat-card widget) that caps the
messages/welcome area at a fixed height:

```css
/* app/globals.css:1333 */
.chat-messages {
  padding: 1rem 1.5rem;
  min-height: 280px;
  max-height: 400px;   /* ← caps the welcome area at 400px */
  overflow-y: auto;
  ...
}
```

`app/layout-shell.css:734` adds a home-page override, but it only resets
`flex`, `display`, `background`, and `border` — it never resets
`max-height`, `min-height`, or `padding`:

```css
/* app/layout-shell.css:734 */
.home-chat-panel .chat-messages {
  flex: 1 !important;
  display: flex !important;
  flex-direction: column !important;
  background: transparent !important;
  border: none !important;
}
```

Because CSS cascade rules apply per-property, the `max-height: 400px` /
`min-height: 280px` / `padding: 1rem 1.5rem` from the base `.chat-messages`
rule survive untouched on the home page. The result: the welcome area is
boxed into a ~400px band, `.composer-shell` and the chip row end up
sitting right after that band instead of at the bottom of the screen, and
everything below reads as a dead zone.

A secondary contributor: `ChatPanel.tsx`'s welcome-message wrapper uses an
inline Tailwind `min-h-[60vh]`, which forces an arbitrary 60% viewport
height regardless of how much space is actually available in the flex
column. This fights with the flex:1 sizing once the max-height leak above
is fixed, and re-introduces uneven spacing.

## Fix

### 1. `app/layout-shell.css` — close the sizing leak

Replace the existing `.home-chat-panel .chat-messages` block (line 734)
with:

```css
.home-chat-panel .chat-messages {
  flex: 1 !important;
  display: flex !important;
  flex-direction: column !important;
  background: transparent !important;
  border: none !important;
  min-height: 0 !important;
  max-height: none !important;
  padding: 1rem 1.5rem 0 !important;
}
```

`min-height: 0` is required (not just "unset") because this element is a
flex child — without it, flexbox's default `min-height: auto` can still
prevent it from shrinking/growing correctly against its sibling
`.composer-shell` elements.

### 2. `app/layout-shell.css` — give the composer breathing room at the bottom

Add bottom padding so the chip row doesn't sit flush against the viewport
edge. Add this new rule directly after `.home-chat-panel .chat-messages`:

```css
.home-chat-panel > .composer-shell:last-child {
  padding-bottom: 20px;
}
```

### 3. `app/layout-shell.css` — mobile parity

The existing mobile query for `.chat-messages` (`app/globals.css:2149`,
`min-height: 240px`) has the same leak. Add a mobile override in the
existing `@media (max-width: 640px)` block in `layout-shell.css` (the one
containing `.gradpath-main { padding-top: 60px; }` at line 363):

```css
@media (max-width: 640px) {
  .home-chat-panel .chat-messages {
    min-height: 0 !important;
    max-height: none !important;
  }
}
```

### 4. `app/components/ChatPanel.tsx` — let the welcome block fill real available space

Line 662, change:

```tsx
<div className="welcome-message flex flex-col items-center justify-center flex-1 h-full min-h-[60vh] relative px-4 py-8 select-none">
```

to:

```tsx
<div className="welcome-message flex flex-col items-center justify-center flex-1 h-full relative px-4 py-8 select-none">
```

Removing `min-h-[60vh]` is safe because `.chat-messages` is now correctly
`flex: 1` with no height cap (fix #1), so `flex-1 h-full` on the
welcome-message already makes it fill exactly the space available above
the composer — no fixed vh guess needed. This does **not** change the
watermark logo's own size or position (`.chat-logo-watermark`,
`layout-shell.css:507`, absolutely centered within this container) — only
how tall the container itself is allowed to be.

## Files touched

| File | Change |
|---|---|
| `app/layout-shell.css` | Replace `.home-chat-panel .chat-messages` rule (~line 734); add bottom-padding rule; add mobile override in existing `@media (max-width: 640px)` block |
| `app/components/ChatPanel.tsx` | Remove `min-h-[60vh]` from welcome-message wrapper (line 662) |

No changes to `app/globals.css` — the legacy `.chat-messages` rule there is
left alone since it's still used by other, non-home chat surfaces (avoids
repeating the earlier mistake of breaking shared classes for a
single-page redesign).

## Explicitly out of scope

- The watermark logo (`.chat-logo-watermark`, `ChatPanel.tsx:664`) — size,
  opacity, and position are untouched.
- `.composer-shell` / `.composer-bar` styling — untouched, only their
  vertical position in the flex column changes as a side effect of the
  `.chat-messages` fix.
- No `position: fixed` or `position: sticky` is introduced. The flex-column
  layout already anchors the composer to the bottom naturally once the
  height leak is closed — this avoids the usual `position: fixed` pitfalls
  (mobile keyboard offset, safe-area insets, z-index stacking with modals).

## Verification checklist

- [ ] On `/`, with no messages sent, the composer + chip row sit flush at
      the bottom of the viewport (Career Simulator/Academic
      Copilot/PYQ Hub/Mini GPT Lab visible directly under the input, ~20px
      from the bottom edge).
- [ ] The welcome heading + watermark logo vertically center in the
      remaining space above the composer, with no visible dead gap.
- [ ] Resize the browser window shorter (e.g. 700px tall) — composer stays
      pinned at the bottom, welcome content compresses instead of pushing
      the composer off-screen.
- [ ] Send a message — `.chat-messages` switches to showing the message
      list, scrolls correctly (`overflow-y: auto` still applies), composer
      stays pinned at the bottom.
- [ ] Mobile viewport (< 640px) — same bottom-docked behavior, no
      leftover 240px/400px height cap.
- [ ] File-upload modal and study modal (both `position: fixed` overlays)
      still open centered over the full screen, unaffected by this change.
