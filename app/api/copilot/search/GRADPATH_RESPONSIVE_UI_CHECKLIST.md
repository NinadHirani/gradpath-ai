# GradPath AI — Cross-Device Responsive UI Brief

**Purpose:** Give an AI coding agent (Antigravity) a precise, scoped spec for making the
existing GradPath AI UI work properly on mobile phones, tablets, and laptops/desktops —
without changing functionality, data flow, or visual identity.

## 🚫 Non-negotiable ground rules (read first)

1. **Layout/CSS only.** This is a responsiveness pass, not a redesign. Do not change colors,
   fonts, copy, business logic, API calls, or component behavior — only how things are
   sized, spaced, stacked, or shown/hidden per breakpoint.
2. **No unrelated changes.** Do not touch `lib/`, `app/api/`, auth logic, payments, or any
   file not named in a task.
3. **One task = one commit.** Each breakpoint/component fix should be its own commit so any
   single fix can be reverted independently.
4. **Test at real breakpoints**, not just by resizing a desktop browser. Verify at minimum:
   - Small phone: 360×740 (e.g. common Android)
   - Large phone: 390×844 / 428×926 (iPhone 12–15 range)
   - Tablet portrait: 768×1024 (iPad)
   - Tablet landscape: 1024×768
   - Small laptop: 1280×800
   - Desktop: 1440×900 and 1920×1080
5. **Don't introduce horizontal scroll** anywhere except explicitly-designed carousels/tables.
6. **Preserve the existing dark app-shell design system** (`--bg-primary`, `--text-primary`,
   etc. CSS variables already defined in `app/globals.css`) — reuse existing variables and
   Tailwind theme tokens, don't hardcode new colors.

---

## Current repo facts the agent should know

- Framework: Next.js 15 App Router, TypeScript, Tailwind v4 (`@theme` in `app/globals.css`),
  plus two global stylesheets: `app/globals.css` (~4300+ lines) and `app/layout-shell.css`
  (app shell / sidebar layout).
- The whole logged-in app is wrapped by `app/components/AppShell.tsx`, which renders
  `Sidebar` + `TopBar` + `{children}` inside a `.gradpath-shell` div, **except** for
  `/onboarding/*` and `/auth/*` routes, which render standalone (no shell).
- `app/layout-shell.css` currently forces:
  ```css
  html, body { height: 100vh !important; overflow: hidden !important; }
  .gradpath-shell { display: flex !important; height: 100vh !important; overflow: hidden !important; }
  ```
  This is a fixed-viewport, no-page-scroll desktop app pattern (sidebar + scrollable content
  panes). This is intentional for the chat app shell — **do not remove it globally**, but it
  is a common source of mobile bugs (100vh issues with mobile browser chrome, content
  clipping) and needs the mobile-specific handling described in Task 1.
- `.sidebar-shell` is already mobile-aware: at `max-width: 768px` it becomes a fixed
  off-canvas drawer (`.sidebar-shell.sidebar-open`) with `.sidebar-hamburger` and
  `.sidebar-overlay` classes already defined in `app/layout-shell.css` (lines ~318–360).
  **Verify this works correctly rather than rebuilding it** — check `Sidebar.tsx`'s
  `mobileOpen` state is actually wired to the hamburger button and overlay click-to-close.
- Only **13** `@media` queries exist across the whole CSS (`app/globals.css`,
  `app/layout-shell.css`), and only ~6 files use Tailwind responsive prefixes (`sm:` `md:`
  `lg:` `xl:`). Most of the UI (chat panel, cards, forms, pricing tables, PYQ hub, study-path,
  copilot, career simulator) has **no or minimal responsive handling** — assume most
  non-audited components need work.
- No `viewport` meta export currently exists in `app/layout.tsx` (Next.js supplies a sane
  default automatically, but confirm it isn't being overridden anywhere and add an explicit
  `export const viewport` if fine-tuning is needed, e.g. disabling zoom-breaking behavior).
- Key routes/components to check: `app/page.tsx` (chat home), `app/components/ChatPanel.tsx`,
  `app/components/FileUpload.tsx`, `app/pricing/page.tsx` + `pricing.css`,
  `app/about/page.tsx`, `app/career/*`, `app/copilot/*`, `app/pyq/*`, `app/pyq-analysis/*`,
  `app/study-path/*`, `app/onboarding/*`, `app/auth/*`, `components/pricing/PricingCard.tsx`,
  `components/checkout/*`.

---

## Breakpoint strategy to use everywhere

Standardize on these breakpoints (Tailwind defaults — reuse them, don't invent new ones):

| Name | Width | Tailwind prefix |
|---|---|---|
| Mobile (base styles) | < 640px | *(no prefix — mobile-first)* |
| Large mobile / small tablet | ≥ 640px | `sm:` |
| Tablet | ≥ 768px | `md:` |
| Small laptop | ≥ 1024px | `lg:` |
| Desktop | ≥ 1280px | `xl:` |
| Wide desktop | ≥ 1536px | `2xl:` |

Write mobile-first: base (unprefixed) styles target phones, then layer up with `sm:`/`md:`/
`lg:` for larger screens. For the existing plain-CSS files (`app/globals.css`,
`app/layout-shell.css`, `app/pricing/pricing.css`), keep using `max-width` media queries
consistent with the existing pattern already in those files (don't mix mobile-first CSS with
the current desktop-first CSS in the same file — match each file's existing convention).

---

## Task 1 — App shell: fixed-viewport layout on mobile
**Files:** `app/layout-shell.css`, `app/components/AppShell.tsx`, `app/components/Sidebar.tsx`,
`app/components/TopBar.tsx`.
**Scope:**
- Confirm/fix the `100vh` issue on mobile browsers (address bar show/hide changes viewport
  height). Add `height: 100dvh` alongside the existing `100vh` fallback:
  ```css
  html, body { height: 100vh; height: 100dvh; overflow: hidden; }
  ```
  (Keep as a progressive enhancement — don't remove the `100vh` fallback for older browsers.)
- Verify the hamburger menu (`.sidebar-hamburger`) is visible and tappable (min 44×44px
  touch target) on all viewports ≤768px, and that `Sidebar.tsx`'s `mobileOpen` state
  correctly toggles `.sidebar-open` and the `.sidebar-overlay`.
- Verify `TopBar.tsx` doesn't overflow or wrap awkwardly on 360px-wide screens (check the
  mode selector, dropdown, and user menu — truncate long chat titles with `text-overflow:
  ellipsis` instead of letting them push layout).
- On tablet portrait (768–1024px), decide and implement a sensible sidebar behavior:
  either keep it collapsed-icon-only (matching desktop's default 64px collapsed state) or
  keep the mobile drawer pattern — pick whichever the existing `max-width: 768px` breakpoint
  already implies and extend consistently up to 900px if gaps exist.

## Task 2 — Chat interface (home page)
**Files:** `app/page.tsx`, `app/components/ChatPanel.tsx`, `app/components/FileUpload.tsx`.
**Scope:**
- Ensure the chat input/composer stays reachable above the mobile on-screen keyboard and
  isn't obscured (avoid `position: fixed` bottom bars overlapping the keyboard without
  padding/viewport handling).
- Ensure message bubbles/content don't overflow horizontally — long unbroken strings (URLs,
  code) should wrap or scroll within their own container (`overflow-x: auto` on code blocks
  only), not push the whole page wider.
- File upload UI: ensure drag-and-drop areas degrade to a tappable "choose file" button on
  touch devices (drag-and-drop has no touch equivalent) — verify a click/tap handler already
  exists; add one if the current implementation only listens for drag events.
- Quiz/Flashcard modules (`app/components/interactive/QuizModule.tsx`,
  `FlashcardModule.tsx`): verify cards/buttons resize and remain tappable (not cramped) on a
  360px-wide screen.

## Task 3 — Marketing pages (About, Pricing, and any new pages from the SEO checklist)
**Files:** `app/about/page.tsx`, `app/pricing/page.tsx` + `app/pricing/pricing.css`,
`components/pricing/PricingCard.tsx`, `components/pricing/BillingToggle.tsx`, and (if already
created) `app/faq/page.tsx`, `app/case-studies/page.tsx`, `app/contact/page.tsx`.
**Scope:**
- Hero sections: font sizes should scale down on mobile (use `clamp()` or responsive
  Tailwind text classes, e.g. `text-3xl md:text-5xl`) so headlines don't overflow or force
  horizontal scroll on narrow screens.
- Pricing cards: stack vertically as a single column on mobile (< 640px), 2-column on
  tablet, 3-column on desktop — verify `PricingCard.tsx`'s parent grid/flex container uses
  responsive column classes rather than a fixed multi-column layout.
- Feature grids (About page's `FEATURES` cards, stats row): switch from a fixed grid to
  1 column (mobile) → 2 columns (tablet) → 3 columns (desktop).
- Any horizontal comparison tables (pricing feature comparison) should either become
  horizontally scrollable with a visible scroll affordance on mobile, or collapse into
  stacked cards — pick based on what's least disruptive to existing markup.

## Task 4 — Product tools (Career Simulator, PYQ Hub, Copilot, Study Path)
**Files:** `app/career/**`, `app/pyq/**`, `app/pyq-analysis/**`, `app/copilot/**`,
`app/study-path/**`, plus any dedicated CSS/components each imports (check for `*.css`
files or heavy inline flex/grid layouts).
**Scope:**
- Audit each route at 360px, 768px, and 1024px widths.
- Multi-panel/split-view layouts (e.g. copilot split panel per
  `COPILOT_SPLIT_PANEL_LAYOUT.md`) should collapse to a single stacked/tabbed view on
  mobile rather than trying to show both panels side-by-side in a viewport too narrow to
  fit them.
- Any data tables (PYQ analysis results, study-path roadmaps) should scroll horizontally
  within their own container on small screens rather than shrinking text unreadably.
- Buttons/controls should be at least 44×44px touch targets and have adequate spacing
  (min 8px) between adjacent tappable elements on touch viewports.

## Task 5 — Auth & onboarding (standalone, no shell)
**Files:** `app/auth/**` (`login`, `signup`, `forgot-password`, etc.), `app/onboarding/**`,
`app/components/auth/**`.
**Scope:**
- These routes render without `AppShell`, so verify they have their own correct
  centered/responsive layout (typically a centered card) at all breakpoints — full-width
  form on mobile with appropriate padding, centered max-width card on desktop.
- Verify form inputs, buttons, and error/toast messages (via `sonner` `Toaster`, already in
  `layout.tsx`) remain visible and don't get cut off on short mobile viewports (check
  onboarding flow steps referenced in `ONBOARDING_FLOW.md` for any fixed-height assumptions).

## Task 6 — Images & media
**Files:** any component using `<img>` or `next/image` (reuse the same audit from the SEO
checklist's Item 16, but this time check `sizes`/responsive dimensions, not just alt text).
**Scope:**
- Ensure images use `next/image` with a `fill` + responsive container, or explicit
  `width`/`height` plus `className="w-full h-auto"` so they scale down within their
  container instead of overflowing on mobile.
- Logo (`public/logo.png`) in `Sidebar`/`TopBar`: confirm it doesn't distort or overflow its
  container at the smallest sidebar/topbar widths.

## Task 7 — Typography & spacing scale
**Files:** `app/globals.css` (global base styles only — do not touch component-specific
selectors unless they're clearly the cause of overflow).
**Scope:**
- Set a sensible base `html { font-size }` and ensure no fixed `px` font sizes below ~14px
  are used for body text on mobile (accessibility minimum).
- Ensure the existing `--container-max-width` (already referenced in `tailwind.config.ts`
  under `maxWidth.container`) is applied with responsive horizontal padding, e.g.
  `padding-inline: 1rem` on mobile, scaling up to `2–4rem` on desktop, so content doesn't
  touch screen edges on phones.
- Add `overflow-x: hidden` only as a last-resort safety net on the top-level page wrapper
  if a specific unfixable overflow source can't be found — prefer fixing the actual
  overflowing element first.

## Task 8 — Touch & interaction states
**Files:** wherever hover-only interactions currently exist (e.g. `.sidebar-shell:hover`
expand-on-hover behavior in `app/layout-shell.css`, any tooltip/dropdown triggered only by
`:hover`).
**Scope:**
- Hover-to-expand sidebar (desktop pattern) has no equivalent on touch devices — confirm the
  existing mobile override (`.sidebar-shell.sidebar-open`) fully replaces reliance on
  `:hover` below 768px, and audit other components for the same hover-only trap (e.g. menus
  that only open on `:hover` with no click/tap fallback).
- Ensure focus states remain visible for keyboard/tab navigation (don't remove `:focus`
  outlines when adjusting `:hover` styles).

## Task 9 — Viewport meta & zoom behavior
**Files:** `app/layout.tsx`.
**Scope:**
- Add an explicit `export const viewport: Viewport = { width: "device-width", initialScale: 1 }`
  from `next/dist/lib/metadata/types/metadata-interface` (`import type { Viewport } from "next"`)
  if not already implicitly correct — verify first with browser dev tools before adding,
  since Next.js sets a correct default automatically; only add this if testing reveals a
  problem (e.g. don't disable pinch-zoom/`user-scalable=no`, which harms accessibility).

## Task 10 — Cross-browser/device smoke test pass
**Files:** none (verification-only task, documented as a checklist for the agent/PR
description, not code).
**Scope:** Manually verify (Chrome DevTools device toolbar is sufficient) at each breakpoint
in the table above, for each of: Home/chat, About, Pricing, FAQ, Case Studies, Career
Simulator, PYQ Hub, Copilot, Study Path, Login/Signup, Onboarding:
- [ ] No horizontal scrollbar/overflow.
- [ ] No overlapping text or buttons.
- [ ] All interactive elements reachable and tappable (≥44×44px).
- [ ] Sidebar/nav opens, closes, and doesn't block content.
- [ ] Forms and modals fit within viewport, keyboard doesn't obscure inputs.
- [ ] Images scale correctly, no distortion or overflow.
- [ ] Text remains legible (no clipped or overlapping type) at every breakpoint.

---

## Suggested execution order

1. Task 1 (app shell) — foundational, everything else lives inside it.
2. Task 9 (viewport meta) — quick, low-risk, do early.
3. Task 7 (typography & spacing base) — sets the scale other fixes build on.
4. Task 2 (chat/home) — highest-traffic surface.
5. Task 3 (marketing pages) — pairs naturally with the SEO/trust checklist work.
6. Task 4 (product tools) — largest surface area, budget the most time here.
7. Task 5 (auth/onboarding).
8. Task 6 (images) and Task 8 (touch/hover states) — can run in parallel with Task 4.
9. Task 10 (smoke test) — always last, after all fixes land.

## Definition of done (per task)
- [ ] Verified at all breakpoints listed in the ground rules using real device widths, not
      just dragging a desktop browser edge.
- [ ] No changes outside layout/spacing/sizing CSS and the responsive-only additions listed.
- [ ] `npm run build` succeeds with no new TypeScript/lint errors.
- [ ] No regression in desktop layout (re-check 1440×900 and 1920×1080 after each fix).
- [ ] Screenshots or screen recordings at 3 breakpoints (mobile/tablet/desktop) attached to
      the PR for the affected page(s).
