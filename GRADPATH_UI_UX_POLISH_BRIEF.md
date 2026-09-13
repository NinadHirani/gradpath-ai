# GradPath AI — UI/UX Look & Feel Polish Brief

**Purpose:** A precise, scoped brief for an AI coding agent (or a developer) to fix the
**visual polish, spacing, alignment, and cross-device layout** of every existing component
and page in this app — **without changing backend logic, API routes, data flow, business
logic, theme colors/tokens, or copy.**

This is a **pure front-end presentation pass**: margins, padding, gaps, alignment, sizing,
typography scale, responsive stacking, and interaction states. Nothing else.

---

## 0. Read this first — Non-negotiable ground rules

1. **Presentation only.** Touch only JSX structure/className props, Tailwind utility
   classes, and CSS files (`app/globals.css`, `app/layout-shell.css`, `*.module.css`,
   feature-scoped `.css` files). Never edit `app/api/**`, `lib/**`, Supabase migrations,
   middleware, hooks that fetch data, or any `route.ts` file.
2. **Do not change the theme.** All existing CSS variables in `app/globals.css`
   (`--color-primary`, `--color-canvas`, `--color-ink`, `--bg-*`, `--text-*`, `--accent-*`,
   `--radius-*`, `--shadow-*`, etc.) and `tailwind.config.ts` tokens stay exactly as they
   are. Reuse them — never introduce new hex colors, new font families, or one-off shadow
   values.
3. **Do not change component logic, props, or state.** No renaming props, no removing
   `useState`/`useEffect`, no changing conditional rendering logic, no altering what data is
   shown — only *how* it's laid out and spaced.
4. **Do not change copy/content**, except where a label is truncated/overflowing purely due
   to a layout bug (fix the layout, not the words).
5. **No new dependencies.** Use Tailwind utilities, the existing CSS variable system, and
   plain CSS already in use in each file's own convention (don't mix mobile-first Tailwind
   with desktop-first plain CSS in the same file).
6. **One component/page = one commit** so any single visual fix can be reverted
   independently without affecting others.
7. **Test at real breakpoints**, not just by dragging a browser edge:
   - 360×740 (small Android phone)
   - 390×844 / 428×926 (iPhone 12–15 range)
   - 768×1024 (iPad portrait)
   - 1024×768 (iPad landscape / small laptop)
   - 1280×800 and 1440×900 (laptop)
   - 1920×1080 (desktop)
8. **Never introduce horizontal scroll** on the page body — only inside explicitly-designed
   carousels, code blocks, or data tables.

---

## 1. Design tokens already available — reuse, don't reinvent

Everything below already exists in `app/globals.css` / `tailwind.config.ts`. Every polish
fix should reference these, never a hardcoded value.

| Category | Tokens |
|---|---|
| Backgrounds | `bg-bg-primary`, `bg-bg-secondary`, `bg-bg-tertiary`, `bg-bg-elevated`, `bg-bg-input` (or `var(--color-canvas)`, `var(--color-surface-card)`, `var(--color-surface-strong)`) |
| Text | `text-text-primary`, `text-text-secondary`, `text-text-tertiary`, `text-text-muted` (or `var(--color-ink)`, `var(--color-body)`, `var(--color-muted)`) |
| Accents | `text-accent-blue` / `-purple` / `-green` / `-red` / `-amber`, plus `-dim` variants |
| Borders | `border-border-subtle`, `border-border-default`, `border-border-hover` (or `var(--color-hairline)`) |
| Radius | `rounded-sm` / `-md` / `-lg` / `-xl` / `-full` → mapped to `var(--radius-*)` |
| Shadow | `shadow-sm` / `-md` / `-lg`, `shadow-glow-blue`, `shadow-glow-purple` |
| Fonts | `font-sans`, `font-mono` → `var(--font-sans)`, `var(--font-mono)` |
| Max width | `max-w-container` → `var(--container-max-width)` |

If a spacing/sizing value is needed that doesn't map cleanly to a Tailwind default, use the
custom spacing scale already declared in `tailwind.config.ts` (`0.25`, `0.5`, `0.75`, `1`,
`1.25`, `1.5`, `2`, `2.5`, `3`, `4` → rem values) before inventing an arbitrary value like
`p-[13px]`.

---

## 2. Standard spacing & sizing scale to apply consistently

Right now spacing is inconsistent across files (mix of `gap-025`, `mb-125`, arbitrary px in
inline styles, and plain Tailwind). Standardize every component onto this scale going
forward — pick the closest existing token, don't invent new ones:

| Use case | Mobile | Tablet (`md:`) | Desktop (`lg:`+) |
|---|---|---|---|
| Page horizontal padding | `1rem` (16px) | `1.5–2rem` | `2–4rem`, capped by `max-w-container` |
| Section vertical rhythm | `2–3rem` between sections | `3–4rem` | `4–6rem` |
| Card internal padding | `1rem` | `1.25–1.5rem` | `1.5–2rem` |
| Gap between grid/flex siblings | `0.75–1rem` | `1–1.5rem` | `1.5–2rem` |
| Gap between form fields | `0.75rem` | `1rem` | `1rem` |
| Touch target minimum | `44×44px` on every button/icon-button/tap target at all sizes |
| Minimum gap between adjacent tap targets | `8px` |
| Minimum body text size | `14px` (never smaller on mobile) |

Apply with mobile-first responsive classes where the file already uses Tailwind
(`p-4 md:p-6 lg:p-8`), or with `max-width` media queries matching the existing convention
where the file uses plain CSS.

---

## 3. Universal polish checklist — apply to every single component

Before moving file-by-file, run this checklist against **every** component listed in
Section 4. Most visual "it looks off" complaints trace back to one of these:

- [ ] **Alignment:** icons, labels, and text baselines line up on a shared axis (no
      1–2px vertical drift between an icon and its adjacent label).
- [ ] **Consistent internal padding** on all cards/panels/buttons of the same type — don't
      let one card use `1rem` and a visually-identical sibling use `12px`.
- [ ] **Consistent gap** between repeated items in a list/grid (no ad hoc extra `mb-*` on
      just one item).
- [ ] **Truncation, not overflow:** long user-generated text (chat titles, file names,
      emails, roadmap titles) gets `truncate` / `text-ellipsis` + `min-width: 0` on flex
      children, never pushes a sibling or causes horizontal scroll.
- [ ] **Responsive typography:** hero/heading sizes use `clamp()` or stepped Tailwind
      classes (`text-2xl md:text-4xl lg:text-5xl`) rather than one fixed size for all
      viewports.
- [ ] **Empty / loading / error states** (`EmptyState.tsx`, `Skeleton.tsx`, `ErrorCard.tsx`)
      are actually wired into every list/data view that can be empty, loading, or errored —
      not just the ones that already have them.
- [ ] **Hover vs. touch:** anything relying on `:hover` alone (tooltips, hover-expand
      sidebar, dropdown reveals) has a working tap/click equivalent below `768px`.
- [ ] **Focus states are visible** (don't remove browser focus rings without providing a
      replacement `focus-visible:ring-*` style) for keyboard/accessibility use.
- [ ] **Images** use `next/image` or explicit `width`/`height` + `w-full h-auto` so they
      scale inside their container instead of overflowing.
- [ ] **No layout shift** between loading and loaded state (reserve space with a skeleton
      of matching dimensions).
- [ ] **Buttons of the same semantic type** (primary/secondary/destructive/ghost) look
      identical in padding, radius, and font-weight everywhere they appear, reusing
      `app/components/Button.tsx` / `components/ui/button.tsx` rather than one-off styled
      `<button>` tags.

---

## 4. Component-by-component pass

Grouped by area. Fix in this order so shared primitives are correct before the pages that
compose them.

### 4.1 Core UI primitives (fix first — everything else depends on these)
`app/components/Button.tsx`, `components/ui/button.tsx`, `app/components/Card.tsx`,
`components/ui/card.tsx`, `app/components/Input.tsx`, `app/components/Modal.tsx`,
`app/components/ui/EmptyState.tsx`, `components/ui/EmptyState.tsx`,
`app/components/ui/ErrorCard.tsx`, `components/ui/ErrorCard.tsx`,
`app/components/ui/Skeleton.tsx`, `components/ui/Skeleton.tsx`, `app/components/TierBadge.tsx`

- Confirm the two parallel copies of `Button`/`Card`/`EmptyState`/`ErrorCard`/`Skeleton`
  (one set under `app/components/`, one under `components/ui/`) render with **identical**
  padding, radius, and font sizing — pick whichever is the current standard and match the
  other visually (don't merge the files/logic — just align the visual spec).
- `Modal.tsx`: verify max-height + internal scroll on mobile so it never gets clipped by
  the viewport top/bottom, and has consistent 1rem+ padding around content on all sizes.
- `TierBadge.tsx`: consistent padding/pill sizing wherever it's dropped into other
  components (Sidebar, TopBar, Pricing cards).

### 4.2 App shell & navigation
`app/components/AppShell.tsx`, `app/components/Sidebar.tsx`, `app/components/TopBar.tsx`,
`app/components/Breadcrumbs.tsx`, `app/components/ModeSwitcher.tsx`,
`app/components/StickyMobileCTA.tsx`, `app/layout-shell.css`

- Sidebar: consistent icon/label alignment and row height across all nav items; collapsed
  (icon-only) state has properly centered icons, not left-shifted ones; mobile drawer has
  correct z-index above content and a visible overlay with adequate tap-to-close area.
- TopBar: no wrapping/overflow at 360px — truncate long titles, keep mode switcher and user
  menu on one row with adequate gap; icon buttons meet the 44×44px target.
- Breadcrumbs: truncate middle segments on narrow screens rather than wrapping to multiple
  lines.
- StickyMobileCTA: doesn't overlap page content or the mobile keyboard; has safe-area
  padding on notch devices (`env(safe-area-inset-bottom)`).

### 4.3 Chat / interactive surfaces
`app/page.tsx`, `app/components/ChatPanel.tsx`, `app/components/FileUpload.tsx`,
`app/components/PromptWidgets.tsx`, `app/components/interactive/QuizModule.tsx`,
`app/components/interactive/FlashcardModule.tsx`

- Chat bubbles: consistent max-width (e.g. `85%` mobile / `70%` desktop), consistent
  padding, code blocks scroll horizontally within themselves only.
- Composer/input bar: consistent padding, stays reachable above the on-screen keyboard,
  send button meets touch target size.
- FileUpload: drop-zone has a visible, adequately-padded tap target as fallback to
  drag-and-drop on touch devices.
- Quiz/Flashcard: card padding and button spacing don't feel cramped at 360px; flip/reveal
  animations don't cause layout jump.

### 4.4 Marketing / public pages
`app/about/page.tsx` + `AboutPageClient.tsx`, `app/faq/page.tsx`,
`app/components/FAQAccordion.tsx`, `app/case-studies/page.tsx`, `app/contact/page.tsx`,
`app/components/Testimonials.tsx`, `app/components/CtaBand.tsx`,
`app/components/ResponseTimePromise.tsx`, `app/components/SiteFooter.tsx`,
`app/components/LocationMap.tsx`, `app/privacy-policy/page.tsx`, `app/not-found.tsx`

- Hero sections: fluid heading sizes, generous but consistent section spacing, CTA buttons
  full-width on mobile / auto-width on desktop.
- Feature/stat grids: 1 column mobile → 2 tablet → 3 desktop, equal card heights within a
  row (`items-stretch`), consistent internal card padding.
- FAQAccordion: consistent row padding, chevron icon vertically centered with the question
  text, adequate tap target for the whole row (not just the icon).
- Footer: link columns stack cleanly on mobile with adequate spacing, no cramped inline
  wrapping.

### 4.5 Pricing & checkout
`app/pricing/page.tsx` + `PricingPageClient.tsx` + `pricing.css`,
`components/pricing/PricingCard.tsx`, `components/pricing/BillingToggle.tsx`,
`components/checkout/UpiPaymentButton.tsx`, `app/subscribe/page.tsx` + `success/page.tsx`,
`app/thank-you/page.tsx`, `app/components/CreditPaywall.tsx`

- Pricing cards: 1 column mobile, 2 tablet, 3 desktop, equal height, "most popular"
  highlighted card doesn't get clipped or misaligned versus its siblings.
- BillingToggle: adequate tap size, label doesn't wrap awkwardly next to the switch.
- Any feature-comparison table: becomes horizontally scrollable with a scroll affordance,
  or collapses to stacked cards, on mobile.
- CreditPaywall modal/banner: consistent padding and button sizing with the rest of the
  Modal system.

### 4.6 Auth & onboarding (standalone layouts — no AppShell)
`app/auth/layout.tsx`, `app/auth/login/page.tsx`, `app/auth/signup/page.tsx`,
`app/auth/forgot-password/page.tsx`, `app/auth/confirm/page.tsx`,
`app/auth/auth-code-error/page.tsx`, `app/components/auth/AuthCard.tsx`,
`app/components/auth/AuthButton.tsx`, `app/components/auth/AuthInput.tsx`,
`app/components/auth/auth.css`, `app/onboarding/page.tsx`,
`app/onboarding/RoadmapPreviewModal.tsx`, `app/onboarding/onboarding.css`

- AuthCard: full-width with `1–1.5rem` side padding on mobile, centered fixed-max-width
  card (e.g. `max-w-md`) on desktop — vertically centered on tall viewports, top-aligned
  with scroll on short ones so nothing gets clipped.
- Form fields/buttons: consistent vertical gap, error/success messages don't shift layout
  when they appear (reserve space or animate height smoothly).
- Onboarding steps: progress indicator and step content have consistent padding at every
  step; RoadmapPreviewModal scrolls internally on small screens instead of overflowing.

### 4.7 Copilot
`app/copilot/page.tsx`, `CopilotSidebar.tsx`, `CopilotSearchView.tsx`,
`ProgressDashboard.tsx`, `RoadmapMap.tsx`, `TopicReadingView.tsx`, `copilot-shared-ui.tsx`,
`app/components/CopilotWidgets.tsx`

- Split-panel layout collapses to a single stacked or tabbed view below `1024px` instead of
  squeezing both panels side-by-side.
- RoadmapMap: nodes/cards retain readable spacing and don't overlap at narrow widths;
  provide horizontal/vertical scroll within the map container rather than shrinking nodes
  illegibly.
- ProgressDashboard: stat cards reflow from a row to a 2-column or 1-column grid on mobile.
- TopicReadingView: comfortable reading line-length (cap content width, e.g. `max-w-2xl`
  to `max-w-3xl`) rather than full-bleed text on wide desktop screens.

### 4.8 PYQ Hub
`app/pyq/page.tsx` (+ `page.module.css`), `app/pyq-analysis/page.tsx`,
`components/PYQWidgets.tsx`

- Upload/analysis result cards: consistent grid gap and card padding at all breakpoints.
- Any results table/list: scrolls horizontally in its own container on mobile rather than
  compressing columns unreadably.

### 4.9 Study Path
`app/study-path/setup/page.tsx`, `app/study-path/[planId]/page.tsx`,
`StudyPathHeader.tsx`, `ViewTabs.tsx`, `TimelineView.tsx`, `CalendarView.tsx`,
`TopicListView.tsx`, `app/study-path/[planId]/today/page.tsx`,
`app/study-path/[planId]/share/page.tsx`

- ViewTabs: tabs scroll horizontally (don't wrap to two rows) if they don't fit at 360px;
  active tab state is clearly distinguished with consistent padding.
- CalendarView: cells remain tappable (≥44px) and legible on mobile — consider a
  condensed/agenda layout below `640px` if the grid becomes too cramped, without changing
  the underlying data logic.
- TimelineView/TopicListView: consistent row height, spacing, and truncation for long topic
  titles.

### 4.10 Misc / utility pages
`app/debug/page.tsx`, `app/debug/auth/page.tsx`, `DebugPanelClient.tsx`,
`app/sandbox/page.tsx` (+ `sandbox.module.css`), `app/sentry-example-page/page.tsx`,
`app/global-error.tsx`

- Lower priority (internal/debug tooling), but still: no horizontal overflow, readable
  padding, consistent use of the same Card/Button primitives as the rest of the app rather
  than raw unstyled elements.

---

## 5. Breakpoint reference (reuse Tailwind defaults — don't invent new ones)

| Name | Width | Tailwind prefix |
|---|---|---|
| Mobile (base, mobile-first) | < 640px | *(unprefixed)* |
| Large mobile / small tablet | ≥ 640px | `sm:` |
| Tablet | ≥ 768px | `md:` |
| Small laptop | ≥ 1024px | `lg:` |
| Desktop | ≥ 1280px | `xl:` |
| Wide desktop | ≥ 1536px | `2xl:` |

Write mobile-first in Tailwind files. In plain-CSS files that are already desktop-first
(`max-width` queries), keep that file's existing direction rather than mixing conventions
within the same file.

---

## 6. Acceptance checklist (per component/page, before marking done)

- [ ] No horizontal scroll at 360px width.
- [ ] All text readable (≥14px) and untruncated except intentionally-truncated
      user-generated strings.
- [ ] All interactive elements ≥44×44px with ≥8px spacing from neighbors on touch
      viewports.
- [ ] Spacing/padding matches Section 2's scale and is consistent with sibling
      components of the same type.
- [ ] No new colors, fonts, radii, or shadows introduced outside the existing token set.
- [ ] No changes to props, state, data-fetching, or copy — verified with a `git diff` that
      touches only `className`, JSX structure for layout wrapping, and CSS files.
- [ ] Verified visually at all six breakpoints listed in Section 0.4.
