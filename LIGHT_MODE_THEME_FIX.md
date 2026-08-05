# LIGHT_MODE_THEME_FIX.md

## Objective
Light mode is currently broken across most of the app. Fix it so light mode renders **purple (`#8251ee`) + white**, consistently, everywhere — without changing dark mode's current appearance in any way.

---

## Root Cause

Your theme system itself is correctly built: `app/globals.css` defines a proper light theme in `:root` and a dark override in `[data-theme="dark"]`, toggled by `app/components/ThemeToggle.tsx`. The bug is that **several files never adopted these tokens** — they hardcode colors that assume a permanently dark canvas. Four distinct patterns, found by direct inspection of the codebase:

### 1. Main app shell hardcodes white-on-dark (`app/layout-shell.css`)
Sidebar, topbar, and nav (the surface every page sits inside) use raw `rgba(255,255,255,X)` for ~50 text/icon/hover values, e.g.:
```css
color: rgba(255, 255, 255, 0.55);   /* line 138 */
background: rgba(255, 255, 255, 0.07); /* line 93 */
```
In light mode the canvas correctly flips to white via `--color-canvas`, but this text stays white — invisible on white. **This is the primary "text is faded/hidden" symptom.**

### 2. Pages that hardcode a permanently-dark background (`pricing.css`, `onboarding.css`)
```css
/* app/pricing/pricing.css line 5 */
.pricing-page { background-color: #0f0f11; }
/* app/onboarding/onboarding.css line 4 */
.onboarding-page { background: #0f0f11; }
```
Neither responds to `[data-theme]`. `onboarding.css` line 8 makes it worse — it *partially* adopted tokens (`color: var(--color-ink, #fff)`), so in light mode the text correctly turns near-black while the background stays hardcoded near-black too → **black-on-black, invisible.** This is the "only certain parts convert to white" symptom: these pages are dark islands floating inside an otherwise-lightened shell.

### 3. A fully self-contained dark design system (`app/components/auth/auth.css`)
Login/signup defines its own scoped tokens on `.auth-page` (`--auth-bg-page: #1a1a1a`, etc.) with zero light variant — internally consistent, so it doesn't look "broken," it just never responds to the toggle.

### 4. The Copilot snake-road map (`app/globals.css`, lines ~4384–5273, the `.copilot-*` rules)
~900 lines / 269 rules using a hardcoded Tailwind-slate palette (`rgba(15,23,42,X)`, `#94a3b8`, `#cbd5e1`, `#ffffff`) completely disconnected from the theme system. Same "always dark" issue as #3.

**Decision (confirmed with Sir):** all four are in scope. Everything becomes theme-aware.

---

## Fix Strategy

### A. New reusable token: the "ink-alpha" scale
Most of the broken values above are really the same idea repeated: *"white text/overlay at X% opacity, assuming a dark canvas behind it."* Instead of hand-tuning ~90 individual values, add one systematic scale to `app/globals.css`, right after the existing theme blocks (after line 278, before the `*` reset rule):

- In `[data-theme="dark"]`: each token equals the **exact original rgba(255,255,255,X)** value → **guarantees zero visual change in dark mode.**
- In `:root` (light): same alpha, base color swapped from white → ink (`rgb(12,10,9)`, i.e. `--color-ink`'s RGB) → gives a coherent, correctly-contrasted light equivalent for free, since a black tint at the same intensity reads correctly on a white canvas.

Add to `:root` (light, default theme block, insert right before the closing `}` at line 203):

```css
  /* Ink-alpha overlay/text scale — theme-aware replacement for hardcoded
     rgba(255,255,255,X) values found throughout layout-shell.css, auth.css,
     pricing.css, onboarding.css, and the .copilot-* block. */
  --ink-a01: rgba(12, 10, 9, 0.01);
  --ink-a02: rgba(12, 10, 9, 0.02);
  --ink-a03: rgba(12, 10, 9, 0.03);
  --ink-a04: rgba(12, 10, 9, 0.04);
  --ink-a045: rgba(12, 10, 9, 0.045);
  --ink-a05: rgba(12, 10, 9, 0.05);
  --ink-a06: rgba(12, 10, 9, 0.06);
  --ink-a07: rgba(12, 10, 9, 0.07);
  --ink-a08: rgba(12, 10, 9, 0.08);
  --ink-a09: rgba(12, 10, 9, 0.09);
  --ink-a10: rgba(12, 10, 9, 0.1);
  --ink-a12: rgba(12, 10, 9, 0.12);
  --ink-a14: rgba(12, 10, 9, 0.14);
  --ink-a18: rgba(12, 10, 9, 0.18);
  --ink-a20: rgba(12, 10, 9, 0.2);
  --ink-a25: rgba(12, 10, 9, 0.25);
  --ink-a28: rgba(12, 10, 9, 0.28);
  --ink-a30: rgba(12, 10, 9, 0.3);
  --ink-a32: rgba(12, 10, 9, 0.32);
  --ink-a35: rgba(12, 10, 9, 0.35);
  --ink-a40: rgba(12, 10, 9, 0.4);
  --ink-a45: rgba(12, 10, 9, 0.45);
  --ink-a50: rgba(12, 10, 9, 0.5);
  --ink-a55: rgba(12, 10, 9, 0.55);
  --ink-a60: rgba(12, 10, 9, 0.6);
  --ink-a65: rgba(12, 10, 9, 0.65);
  --ink-a70: rgba(12, 10, 9, 0.7);
  --ink-a75: rgba(12, 10, 9, 0.75);
  --ink-a80: rgba(12, 10, 9, 0.8);
  --ink-a85: rgba(12, 10, 9, 0.85);
  --ink-a90: rgba(12, 10, 9, 0.9);
  --ink-a92: rgba(12, 10, 9, 0.92);
```

Add to `[data-theme="dark"]` (insert right before its closing `}` at line 278):

```css
  /* Ink-alpha overlay/text scale — dark values are the exact literals
     already used across the codebase today. No visual change in dark mode. */
  --ink-a01: rgba(255, 255, 255, 0.01);
  --ink-a02: rgba(255, 255, 255, 0.02);
  --ink-a03: rgba(255, 255, 255, 0.03);
  --ink-a04: rgba(255, 255, 255, 0.04);
  --ink-a045: rgba(255, 255, 255, 0.045);
  --ink-a05: rgba(255, 255, 255, 0.05);
  --ink-a06: rgba(255, 255, 255, 0.06);
  --ink-a07: rgba(255, 255, 255, 0.07);
  --ink-a08: rgba(255, 255, 255, 0.08);
  --ink-a09: rgba(255, 255, 255, 0.09);
  --ink-a10: rgba(255, 255, 255, 0.1);
  --ink-a12: rgba(255, 255, 255, 0.12);
  --ink-a14: rgba(255, 255, 255, 0.14);
  --ink-a18: rgba(255, 255, 255, 0.18);
  --ink-a20: rgba(255, 255, 255, 0.2);
  --ink-a25: rgba(255, 255, 255, 0.25);
  --ink-a28: rgba(255, 255, 255, 0.28);
  --ink-a30: rgba(255, 255, 255, 0.3);
  --ink-a32: rgba(255, 255, 255, 0.32);
  --ink-a35: rgba(255, 255, 255, 0.35);
  --ink-a40: rgba(255, 255, 255, 0.4);
  --ink-a45: rgba(255, 255, 255, 0.45);
  --ink-a50: rgba(255, 255, 255, 0.5);
  --ink-a55: rgba(255, 255, 255, 0.55);
  --ink-a60: rgba(255, 255, 255, 0.6);
  --ink-a65: rgba(255, 255, 255, 0.65);
  --ink-a70: rgba(255, 255, 255, 0.7);
  --ink-a75: rgba(255, 255, 255, 0.75);
  --ink-a80: rgba(255, 255, 255, 0.8);
  --ink-a85: rgba(255, 255, 255, 0.85);
  --ink-a90: rgba(255, 255, 255, 0.9);
  --ink-a92: rgba(255, 255, 255, 0.92);
```

Rule of thumb going forward: **any new "subtle overlay" or "text on canvas at reduced opacity" should use `var(--ink-aXX)`, never a raw `rgba(255,255,255,X)` or `rgba(0,0,0,X)`.**

For **100%-opacity** "white text on canvas" cases (e.g. `color: white;` used directly, not as an overlay), do **not** use the ink-alpha scale — use the token that already exists and already flips correctly: `var(--color-ink)`.

Do **not** touch: `color: white` / `color: var(--color-on-primary)` where the element's own `background` is `var(--color-primary)` (purple). White-on-purple is correct in both themes — leave unchanged. Also leave the brand purple/cyan/green/red accent colors (`#8251ee`, `#22d3ee`, `#10b981`, `#f87171`, etc.) untouched everywhere in this task — they're decorative accents that already read fine on both white and dark canvases; they are not part of this bug.

---

### B. `app/layout-shell.css` — replace every hardcoded value

Global find-and-replace within this file only. Every occurrence of the value on the left becomes the token on the right (verified counts from the current file):

| Old value | Occurrences | New |
|---|---|---|
| `rgba(255, 255, 255, 0.92)` | 1 | `var(--ink-a92)` |
| `rgba(255, 255, 255, 0.9)` | 2 | `var(--ink-a90)` |
| `rgba(255, 255, 255, 0.85)` | 4 | `var(--ink-a85)` |
| `rgba(255, 255, 255, 0.8)` | 1 | `var(--ink-a80)` |
| `rgba(255, 255, 255, 0.75)` | 1 | `var(--ink-a75)` |
| `rgba(255, 255, 255, 0.7)` | 1 | `var(--ink-a70)` |
| `rgba(255, 255, 255, 0.6)` | 2 | `var(--ink-a60)` |
| `rgba(255, 255, 255, 0.55)` | 2 | `var(--ink-a55)` |
| `rgba(255, 255, 255, 0.5)` | 2 | `var(--ink-a50)` |
| `rgba(255, 255, 255, 0.45)` | 1 | `var(--ink-a45)` |
| `rgba(255, 255, 255, 0.4)` | 1 | `var(--ink-a40)` |
| `rgba(255, 255, 255, 0.35)` | 2 | `var(--ink-a35)` |
| `rgba(255, 255, 255, 0.32)` | 1 | `var(--ink-a32)` |
| `rgba(255, 255, 255, 0.3)` | 1 | `var(--ink-a30)` |
| `rgba(255, 255, 255, 0.28)` | 1 | `var(--ink-a28)` |
| `rgba(255, 255, 255, 0.14)` | 1 | `var(--ink-a14)` |
| `rgba(255, 255, 255, 0.1)` | 4 | `var(--ink-a10)` |
| `rgba(255, 255, 255, 0.09)` | 1 | `var(--ink-a09)` |
| `rgba(255, 255, 255, 0.08)` | 4 | `var(--ink-a08)` |
| `rgba(255, 255, 255, 0.07)` | 6 | `var(--ink-a07)` |
| `rgba(255, 255, 255, 0.06)` | 4 | `var(--ink-a06)` |
| `rgba(255, 255, 255, 0.05)` | 2 | `var(--ink-a05)` |
| `rgba(255, 255, 255, 0.045)` | 1 | `var(--ink-a045)` |
| `rgba(255, 255, 255, 0.04)` | 2 | `var(--ink-a04)` |
| `color: white;` (line 722) | 1 | `color: var(--color-ink);` |
| `color: #fff;` (line 62) | 1 | `color: var(--color-ink);` |

**Also fix, same file:** any `border` declarations using these rgba values as hairlines should use the token too (they're covered by the table above — `border: 0.5px solid rgba(255,255,255,0.08)` → `border: 0.5px solid var(--ink-a08)`, etc. Apply the substitution regardless of CSS property — `color`, `background`, `border`, `border-top-color`, `box-shadow` all get the same value→token swap).

---

### C. `app/pricing/pricing.css`

**1. Page background** (line 5) — currently permanently dark:
```css
.pricing-page {
  background-color: var(--color-canvas);
}
```

**2. All `rgba(255,255,255,X)` / `#fff` values** — same substitution method as layout-shell.css:

| Old value | New |
|---|---|
| `#fff` (9×, all `color:` or `background:`) | `var(--color-ink)` if used as `color:`; `var(--color-surface-card)` if used as `background:` (check each — the toggle thumb at line 57 is a `background: #fff` circle, keep it a solid surface color: `var(--color-surface-card)`) |
| `rgba(255, 255, 255, 0.9)` | `var(--ink-a90)` |
| `rgba(255, 255, 255, 0.65)` | `var(--ink-a65)` |
| `rgba(255, 255, 255, 0.5)` | `var(--ink-a50)` |
| `rgba(255, 255, 255, 0.45)` | `var(--ink-a45)` |
| `rgba(255, 255, 255, 0.4)` | `var(--ink-a40)` |
| `rgba(255, 255, 255, 0.35)` | `var(--ink-a35)` |
| `rgba(255, 255, 255, 0.28)` | `var(--ink-a28)` |
| `rgba(255, 255, 255, 0.25)` | `var(--ink-a25)` |
| `rgba(255, 255, 255, 0.18)` | `var(--ink-a18)` |
| `rgba(255, 255, 255, 0.1)` | `var(--ink-a10)` |
| `rgba(255, 255, 255, 0.08)` | `var(--ink-a08)` |
| `rgba(255, 255, 255, 0.06)` | `var(--ink-a06)` |
| `rgba(255, 255, 255, 0.04)` | `var(--ink-a04)` |

Leave `#7c6ff7`, `#a89af8`, `rgba(124,111,247,X)` (purple accent), `#4ade80`, `rgba(74,222,128,X)`, `rgba(34,197,94,X)` (green "save" badge) untouched — decorative accents, not part of the bug.

---

### D. `app/onboarding/onboarding.css`

Same two moves:

**1. Page background** (line 4):
```css
.onboarding-page {
  background: var(--color-canvas);
  color: var(--color-ink); /* remove the "#fff" fallback — it's no longer needed once background is theme-aware */
}
```

**2. Substitution table:**

| Old value | New |
|---|---|
| `#fff` (6×) | `var(--color-ink)` (all 6 uses in this file are `color:`) |
| `rgba(255, 255, 255, 0.75)` | `var(--ink-a75)` |
| `rgba(255, 255, 255, 0.65)` | `var(--ink-a65)` |
| `rgba(255, 255, 255, 0.55)` | `var(--ink-a55)` |
| `rgba(255, 255, 255, 0.4)` | `var(--ink-a40)` |
| `rgba(255, 255, 255, 0.35)` | `var(--ink-a35)` |
| `rgba(255, 255, 255, 0.25)` | `var(--ink-a25)` |
| `rgba(255, 255, 255, 0.2)` | `var(--ink-a20)` |
| `rgba(255, 255, 255, 0.1)` | `var(--ink-a10)` |
| `rgba(255, 255, 255, 0.08)` | `var(--ink-a08)` |
| `rgba(255, 255, 255, 0.06)` | `var(--ink-a06)` |
| `rgba(255, 255, 255, 0.04)` | `var(--ink-a04)` |

Leave `#a89af8`, `#7c6ff7`, `rgba(124,111,247,X)` (purple accent) and `#ef4444` (error red) untouched.

---

### E. `app/components/auth/auth.css`

This file currently defines all its tokens once on `.auth-page` with no theme branching. Restructure into the same `:root` / `[data-theme="dark"]` pattern the rest of the app uses. **Delete the current single `:root` token block at lines 6–63** and replace with two theme-scoped blocks:

```css
/* ── Auth-Scoped Tokens — Light (default) ──────────────── */
.auth-page {
  --auth-bg-page: var(--color-canvas);
  --auth-bg-doodles: var(--ink-a04);

  --auth-card-bg: var(--color-surface-card);
  --auth-card-border: var(--color-hairline);
  --auth-card-shadow: 0 24px 60px var(--ink-a10);

  --auth-icon-chip-bg: var(--color-surface-strong);
  --auth-icon-chip-border: var(--color-hairline-strong);
  --auth-icon-chip-shadow: 0 8px 24px var(--ink-a08);

  --auth-text-primary: var(--color-ink);
  --auth-text-secondary: var(--color-body);
  --auth-text-muted: var(--color-muted);
  --auth-text-link: var(--color-primary);
  --auth-text-link-hover: var(--color-primary-active);

  --auth-input-bg: var(--color-surface-card);
  --auth-input-border: var(--color-hairline-strong);
  --auth-input-border-focus: var(--color-primary);
  --auth-input-text: var(--color-ink);
  --auth-input-placeholder: var(--color-muted-soft);
  --auth-input-icon: var(--color-muted);

  --auth-btn-primary-bg: var(--color-primary);
  --auth-btn-primary-text: var(--color-on-primary);
  --auth-btn-primary-hover-bg: var(--color-primary-active);

  --auth-btn-google-bg: var(--color-surface-card);
  --auth-btn-google-text: var(--color-ink);
  --auth-btn-google-hover-bg: var(--color-surface-strong);

  --auth-divider-color: var(--color-hairline);

  --auth-footer-text: var(--color-muted);
  --auth-avatar-bg: var(--color-surface-strong);
  --auth-avatar-border: var(--color-hairline-strong);
  --auth-star-color: var(--color-primary);

  --auth-error-border: var(--color-error);
  --auth-error-text: var(--color-error);
  --auth-error-bg: rgba(220, 38, 38, 0.08);

  --auth-font-sans: 'Inter', 'SF Pro Display', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

/* ── Auth-Scoped Tokens — Dark (exact preservation of current design) ──── */
[data-theme="dark"] .auth-page {
  --auth-bg-page: #1a1a1a;
  --auth-bg-doodles: rgba(255, 255, 255, 0.04);

  --auth-card-bg: rgba(38, 38, 38, 0.92);
  --auth-card-border: rgba(255, 255, 255, 0.08);
  --auth-card-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);

  --auth-icon-chip-bg: rgba(50, 50, 50, 0.95);
  --auth-icon-chip-border: rgba(255, 255, 255, 0.10);
  --auth-icon-chip-shadow: 0 8px 24px rgba(0, 0, 0, 0.40);

  --auth-text-primary: #FFFFFF;
  --auth-text-secondary: rgba(255, 255, 255, 0.55);
  --auth-text-muted: rgba(255, 255, 255, 0.35);
  --auth-text-link: #FFFFFF;
  --auth-text-link-hover: rgba(255, 255, 255, 0.75);

  --auth-input-bg: rgba(50, 50, 50, 0.80);
  --auth-input-border: rgba(255, 255, 255, 0.10);
  --auth-input-border-focus: rgba(255, 255, 255, 0.30);
  --auth-input-text: rgba(255, 255, 255, 0.85);
  --auth-input-placeholder: rgba(255, 255, 255, 0.30);
  --auth-input-icon: rgba(255, 255, 255, 0.35);

  --auth-btn-primary-bg: rgba(68, 68, 68, 0.90);
  --auth-btn-primary-text: #FFFFFF;
  --auth-btn-primary-hover-bg: rgba(85, 85, 85, 0.95);

  --auth-btn-google-bg: rgba(55, 55, 55, 0.85);
  --auth-btn-google-text: #FFFFFF;
  --auth-btn-google-hover-bg: rgba(70, 70, 70, 0.95);

  --auth-divider-color: rgba(255, 255, 255, 0.12);

  --auth-footer-text: rgba(255, 255, 255, 0.40);
  --auth-avatar-bg: rgba(50, 50, 50, 0.80);
  --auth-avatar-border: rgba(255, 255, 255, 0.12);
  --auth-star-color: rgba(255, 255, 255, 0.85);

  --auth-error-border: #FF6B6B;
  --auth-error-text: #FF6B6B;
  --auth-error-bg: rgba(255, 107, 107, 0.08);
}
```

Everything below line 63 in the current file (all the `.auth-*` component rules) is unchanged — they already consume `var(--auth-*)`, so they'll pick up whichever theme block is active automatically. This is a pure token-source swap, zero risk to dark mode (dark values above are copy-pasted verbatim from the current file), and gives light mode a proper purple-CTA, white-card login screen.

---

### F. `app/globals.css` — scattered hardcoded values outside the copilot block

Substitute using the same table method, file-wide (excluding the `:root`/`[data-theme="dark"]` token definitions themselves, lines 99–278, and excluding the `.copilot-*` block handled separately in section G):

| Old value | New |
|---|---|
| `rgba(255, 255, 255, 0.06)` (nav-link-active, line 3311) | `var(--ink-a06)` |
| `rgba(255, 255, 255, 0.05)` (bot-message content, upload-area area) | `var(--ink-a05)` |
| `rgba(255, 255, 255, 0.04)` (source-citation-item, mentor-task-list) | `var(--ink-a04)` |
| `rgba(255, 255, 255, 0.03)` (mentor-stat-card) | `var(--ink-a03)` |
| `rgba(255, 255, 255, 0.02)` (mentor-task-list/roadmap-list) | `var(--ink-a02)` |
| `rgba(255, 255, 255, 0.01)` (upload-area) | `var(--ink-a01)` |
| `background: #fff;` (`.doc-list-panel`, line 2329) | `background: var(--color-surface-card);` |
| `color: white;` where `background` on the *same rule* is `var(--color-primary)` or `transparent` sitting on a colored icon chip (lines 651, 789, 1393, 1748, 2455) | Check each: if the parent element's background is purple (`var(--color-primary)`) → leave as-is (white-on-purple is correct both themes). If `background: transparent` sitting directly on the page canvas (line 789 `.new-chat-btn`, line 1393 `.bot-message .message-avatar` if it has no colored fill) → `color: var(--color-ink);` |

`.user-message .message-content` (line 1412, `background: rgba(16, 163, 249, 0.1)`) and similar tinted-info backgrounds are fine as-is — translucent brand-blue tint reads correctly on both light and dark canvases; leave untouched.

---

### G. `app/globals.css` — the `.copilot-*` block (lines ~4384–5273)

Add 8 new scoped tokens (insert near the top of the copilot section, e.g. right before `.copilot-map-wrap` at line 4384):

```css
/* ── Copilot Map/Trail/Reading-View — theme-aware surface tokens ──────── */
.copilot-split-panel {
  --copilot-surface-1: var(--color-surface-card);   /* strong panel/dropdown bg */
  --copilot-surface-2: var(--color-surface-strong); /* card/row bg */
  --copilot-surface-3: var(--ink-a04);              /* soft hover tint */
  --copilot-border-1: var(--color-hairline-strong); /* strong divider */
  --copilot-border-2: var(--color-hairline);        /* default border */
  --copilot-text-1: var(--color-ink);               /* primary/emphasis text */
  --copilot-text-2: var(--color-body);              /* secondary label text */
  --copilot-text-3: var(--color-muted);              /* tertiary/icon text */
}

[data-theme="dark"] .copilot-split-panel {
  --copilot-surface-1: rgba(15, 23, 42, 0.95);
  --copilot-surface-2: rgba(30, 41, 59, 0.7);
  --copilot-surface-3: rgba(255, 255, 255, 0.04);
  --copilot-border-1: rgba(51, 65, 85, 0.7);
  --copilot-border-2: rgba(51, 65, 85, 0.4);
  --copilot-text-1: #ffffff;
  --copilot-text-2: #94a3b8;
  --copilot-text-3: #64748b;
}
```

> **Note:** `--copilot-surface-1`/`-2` and `--copilot-border-1`/`-2` in dark mode consolidate ~8 near-duplicate opacity variants (0.8/0.85/0.9/0.95/0.98 for panels, 0.3/0.4/0.5/0.6/0.8 for borders) down to one canonical value each. This is a deliberate, imperceptible simplification (DRY) — the difference between e.g. `rgba(30,41,59,0.6)` and `rgba(30,41,59,0.7)` isn't visually distinguishable. Flagging it explicitly since the rest of this spec preserves dark-mode values with pixel-exact precision.

**Substitution table for the `.copilot-*` rules** (apply throughout lines 4384–5273):

| Old value(s) | New |
|---|---|
| `rgba(15, 23, 42, 0.8)` through `rgba(15, 23, 42, 0.98)` (panel/dropdown backgrounds) | `var(--copilot-surface-1)` |
| `rgba(30, 41, 59, 0.4)` through `rgba(30, 41, 59, 0.9)` (card/row/hover backgrounds) | `var(--copilot-surface-2)` |
| `rgba(255,255,255,0.04)` (one occurrence, hover tint) | `var(--copilot-surface-3)` |
| `rgba(51, 65, 85, 0.3)` through `rgba(51, 65, 85, 0.8)` (borders/dividers) | `var(--copilot-border-1)` |
| `#ffffff` (16×, primary/hover-emphasis text) | `var(--copilot-text-1)` |
| `#94a3b8` (19×, default label text) | `var(--copilot-text-2)` |
| `#cbd5e1`, `#e2e8f0` (1× each, body text) | `var(--copilot-text-2)` |
| `#64748b` (2×, muted icon text) | `var(--copilot-text-3)` |
| `rgba(0, 0, 0, 0.5)` (box-shadow, 2×) | `var(--ink-a50)` in light / leave as `rgba(0,0,0,0.5)` in dark (shadows don't need inversion — a black shadow reads correctly under a light or dark panel alike; this one specifically is fine to leave untouched) |

**Do not touch:** `#8251ee`, `#a99bff`, `rgba(130,81,238,X)` (brand purple), `#22d3ee`, `rgba(6,182,212,X)`, `rgba(34,211,238,X)` (cyan accent), `#10b981`, `#059669`, `rgba(16,185,129,X)` (green/success), `#f87171` (red/error), `#6366f1`, `#0f172a` (single-use, verify context before touching — likely a decorative gradient stop, leave as-is unless it's a text/bg contrast issue). These are intentional brand/accent colors that already read correctly on both light and dark canvases.

Also add `copilot-split-panel` as a class on the root wrapping element of the Copilot split view if it isn't already present — check the component that renders `.copilot-map-wrap` / `.copilot-split-home` (per project memory, this is the split-panel layout: resizable left road/trail, right reading/home) and confirm the outer container carries `.copilot-split-panel` so the scoped tokens above apply. If the actual outer class differs, use that real class name instead of introducing a new one.

---

## Out of Scope (confirm no accidental changes)
- Brand purple `#8251ee` / `--color-primary` — unchanged, same value both themes.
- Cyan, green, red accent colors anywhere in the app — unchanged.
- `ThemeToggle.tsx` — logic already correct, no changes needed.
- Any `[data-theme="dark"]` value introduced or modified in this spec must be byte-for-byte identical to what's currently rendered, with the one flagged exception in section G (copilot surface/border consolidation).

---

## QA Checklist (for Antigravity / manual verification after implementation)
- [ ] Toggle to dark mode: sidebar, topbar, chat, pricing, onboarding, auth, and Copilot map all look **pixel-identical** to before this change.
- [ ] Toggle to light mode: sidebar/topbar text is fully legible (no white-on-white).
- [ ] Toggle to light mode: pricing page and onboarding flow are white/purple, not a dark rectangle.
- [ ] Toggle to light mode: login/signup card is white with purple primary button, not dark.
- [ ] Toggle to light mode: Copilot snake-road map, unit trail, and reading view are white/purple, all text legible.
- [ ] Toggle rapidly back and forth a few times — no flash of unstyled/wrong-colored content, no layout shift.
- [ ] Check hover/focus/active states in light mode specifically (many of the fixed values are hover backgrounds — verify they're visible but still subtle).
