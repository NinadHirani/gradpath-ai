# AI Academic Strategist — Login Page Design Specification

> **Purpose:** This document is the single source of truth for the login page UI and the design system it establishes. Every other auth page (Sign Up, Forgot Password, Reset Password, Email Confirmation) must be built from these exact tokens. Do not deviate.

---

## 1. Visual Design Overview

The login page uses a **dark glassmorphism** aesthetic:

- **Background:** Near-black textured/gradient canvas with faint academic doodle illustrations (diploma scroll, lightbulb, atom, geometry shapes) drawn as low-opacity white line art, scattered across the full viewport.
- **Card:** A floating frosted-glass modal centered on screen, with soft border and elevated shadow.
- **Lock Icon:** Floats above the card (negative margin), centered horizontally — the card's visual anchor.
- **Bottom Chrome:** "BACK TO HOME" link below the card; "N" avatar chip and a 4-point star icon in the bottom corners.

---

## 2. Color Tokens

```css
/* ── Background ─────────────────────────────────── */
--bg-page:          #1a1a1a;   /* page canvas (near-black dark charcoal) */
--bg-doodles:       rgba(255,255,255,0.04);  /* academic illustration opacity */

/* ── Card ───────────────────────────────────────── */
--card-bg:          rgba(38, 38, 38, 0.92);  /* frosted dark glass */
--card-border:      rgba(255,255,255,0.08);  /* subtle hairline border */
--card-shadow:      0 24px 60px rgba(0,0,0,0.55);

/* ── Lock Icon Chip ─────────────────────────────── */
--icon-chip-bg:     rgba(50, 50, 50, 0.95);
--icon-chip-border: rgba(255,255,255,0.10);
--icon-chip-shadow: 0 8px 24px rgba(0,0,0,0.40);

/* ── Typography ─────────────────────────────────── */
--text-primary:     #FFFFFF;
--text-secondary:   rgba(255,255,255,0.55);   /* subtitle, labels */
--text-muted:       rgba(255,255,255,0.35);   /* "OR CONTINUE WITH" divider */
--text-link:        #FFFFFF;                  /* "Forgot password?", "Sign up for free" — white, slightly bolder */
--text-link-hover:  rgba(255,255,255,0.75);

/* ── Inputs ─────────────────────────────────────── */
--input-bg:         rgba(50, 50, 50, 0.80);
--input-border:     rgba(255,255,255,0.10);
--input-border-focus: rgba(255,255,255,0.30);
--input-text:       rgba(255,255,255,0.85);
--input-placeholder:rgba(255,255,255,0.30);
--input-icon:       rgba(255,255,255,0.35);

/* ── Sign In Button ─────────────────────────────── */
--btn-primary-bg:   rgba(68, 68, 68, 0.90);   /* medium-dark charcoal pill */
--btn-primary-text: #FFFFFF;
--btn-primary-hover-bg: rgba(85, 85, 85, 0.95);

/* ── Google Button ──────────────────────────────── */
--btn-google-bg:    rgba(55, 55, 55, 0.85);   /* slightly lighter than Sign In */
--btn-google-text:  #FFFFFF;
--btn-google-hover-bg: rgba(70, 70, 70, 0.95);

/* ── Divider ─────────────────────────────────────── */
--divider-color:    rgba(255,255,255,0.12);

/* ── Footer Chrome ───────────────────────────────── */
--footer-text:      rgba(255,255,255,0.40);
--avatar-bg:        rgba(50,50,50,0.80);
--avatar-border:    rgba(255,255,255,0.12);
--star-color:       rgba(255,255,255,0.85);
```

---

## 3. Typography Tokens

```css
/* Font Stack */
--font-sans: 'Inter', 'SF Pro Display', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;

/* Scale */
--text-title:    clamp(28px, 4vw, 36px);   /* "Welcome Back" */
--text-subtitle: 15px;                      /* "Sign in to your academic strategist" */
--text-label:    13px;                      /* Field labels "Email Address", "Password" */
--text-input:    15px;                      /* Input field value text */
--text-btn:      15px;                      /* Button text */
--text-link-sm:  13px;                      /* "Forgot password?", "Sign up for free" */
--text-divider:  11px;                      /* "OR CONTINUE WITH" */
--text-footer:   12px;                      /* "← BACK TO HOME" */
--text-avatar:   13px;                      /* "N" in avatar chip */

/* Weights */
--weight-title:    700;   /* "Welcome Back" — bold */
--weight-subtitle: 400;
--weight-label:    500;
--weight-btn:      500;
--weight-link:     600;   /* "Sign up for free" — slightly heavier */
--weight-divider:  500;
--weight-footer:   500;

/* Letter Spacing */
--tracking-title:   -0.5px;
--tracking-divider: 1.5px;
--tracking-footer:  1.2px;
```

---

## 4. Layout & Spacing

### Page Layout
```
Full Viewport — centered flex column
  background: var(--bg-page)
  min-height: 100vh
  display: flex
  align-items: center
  justify-content: center
  position: relative
  overflow: hidden
```

### Lock Icon (Floating above card)
```
Position: absolute, centered horizontally
  top offset: -44px from card top edge
  width: 72px
  height: 72px
  border-radius: 20px
  background: var(--icon-chip-bg)
  border: 1px solid var(--icon-chip-border)
  box-shadow: var(--icon-chip-shadow)
  display: flex; align-items: center; justify-content: center

  Lock SVG icon:
    width: 28px
    color: white
    stroke-width: 1.8
```

### Card
```
  width: 460px
  max-width: calc(100vw - 32px)   /* mobile safe */
  padding: 48px 40px 36px 40px
  border-radius: 20px
  background: var(--card-bg)
  border: 1px solid var(--card-border)
  box-shadow: var(--card-shadow)
  backdrop-filter: blur(20px)
  position: relative
  margin-top: 44px   /* compensate for floating icon */
```

### Card Internal Spacing
```
  Title block:       margin-bottom: 32px
  Field group:       margin-bottom: 20px (between Email and Password blocks)
  Label → Input gap: 8px
  Sign In button:    margin-top: 8px, margin-bottom: 20px
  Divider row:       margin-bottom: 16px
  Google button:     margin-bottom: 24px
  Signup link:       no extra margin (bottom of card)
```

### Below-Card Elements
```
  margin-top: 24px
  "← BACK TO HOME":
    font-size: var(--text-footer)
    letter-spacing: var(--tracking-footer)
    text-transform: uppercase
    color: var(--footer-text)

  "N" Avatar chip (bottom-left corner of viewport):
    position: fixed; bottom: 20px; left: 20px
    width: 36px; height: 36px
    border-radius: 50%
    background: var(--avatar-bg)
    border: 1px solid var(--avatar-border)

  4-Point Star (bottom-right corner):
    position: fixed; bottom: 20px; right: 20px
    color: var(--star-color)
    font-size: 28px   /* or SVG star shape */
```

---

## 5. Component Specs

### Heading Block
```html
<div class="card-header">
  <h1>Welcome Back</h1>
  <p>Sign in to your <em>academic strategist</em></p>
</div>
```
```css
.card-header h1 {
  font-size: var(--text-title);
  font-weight: var(--weight-title);
  color: var(--text-primary);
  letter-spacing: var(--tracking-title);
  text-align: center;
  margin: 0 0 8px;
}
.card-header p {
  font-size: var(--text-subtitle);
  color: var(--text-secondary);
  text-align: center;
  margin: 0;
}
.card-header p em {
  font-style: italic;
  color: var(--text-secondary);
}
```

---

### Input Fields

**Email Address field:**
```html
<div class="field-group">
  <label>Email Address</label>
  <div class="input-wrapper">
    <span class="input-icon"><!-- envelope SVG --></span>
    <input type="email" placeholder="name@university.edu" />
    <span class="input-suffix"><!-- small crest/badge SVG icon --></span>
  </div>
</div>
```

**Password field:**
```html
<div class="field-group">
  <div class="field-label-row">
    <label>Password</label>
    <a href="/forgot-password">Forgot password?</a>
  </div>
  <div class="input-wrapper">
    <input type="password" />
  </div>
</div>
```

```css
.field-group label {
  font-size: var(--text-label);
  font-weight: var(--weight-label);
  color: var(--text-secondary);
  display: block;
  margin-bottom: 8px;
}
.field-label-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}
.field-label-row a {
  font-size: var(--text-link-sm);
  font-weight: var(--weight-link);
  color: var(--text-link);
  text-decoration: none;
}
.field-label-row a:hover { color: var(--text-link-hover); }

.input-wrapper {
  display: flex;
  align-items: center;
  background: var(--input-bg);
  border: 1px solid var(--input-border);
  border-radius: 10px;
  padding: 0 14px;
  height: 48px;
  gap: 10px;
  transition: border-color 0.2s;
}
.input-wrapper:focus-within {
  border-color: var(--input-border-focus);
}
.input-wrapper input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  font-size: var(--text-input);
  color: var(--input-text);
  font-family: var(--font-sans);
}
.input-wrapper input::placeholder {
  color: var(--input-placeholder);
}
.input-icon, .input-suffix {
  color: var(--input-icon);
  display: flex;
  align-items: center;
  flex-shrink: 0;
}
```

---

### Sign In Button

```html
<button class="btn-primary">
  Sign In →
</button>
```
```css
.btn-primary {
  width: 100%;
  height: 50px;
  border-radius: 10px;
  background: var(--btn-primary-bg);
  border: 1px solid rgba(255,255,255,0.08);
  color: var(--btn-primary-text);
  font-size: var(--text-btn);
  font-weight: var(--weight-btn);
  font-family: var(--font-sans);
  cursor: pointer;
  transition: background 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.btn-primary:hover { background: var(--btn-primary-hover-bg); }
```

---

### Divider Row

```html
<div class="divider-row">
  <hr />
  <span>OR CONTINUE WITH</span>
  <hr />
</div>
```
```css
.divider-row {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--text-muted);
  font-size: var(--text-divider);
  font-weight: var(--weight-divider);
  letter-spacing: var(--tracking-divider);
}
.divider-row hr {
  flex: 1;
  border: none;
  border-top: 1px solid var(--divider-color);
}
```

---

### Google Button

```html
<button class="btn-google">
  <svg><!-- Google 'G' colorful SVG logo --></svg>
  Continue with Google
</button>
```
```css
.btn-google {
  width: 100%;
  height: 50px;
  border-radius: 10px;
  background: var(--btn-google-bg);
  border: 1px solid rgba(255,255,255,0.08);
  color: var(--btn-google-text);
  font-size: var(--text-btn);
  font-weight: var(--weight-btn);
  font-family: var(--font-sans);
  cursor: pointer;
  transition: background 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}
.btn-google:hover { background: var(--btn-google-hover-bg); }

/* Google icon wrapper */
.btn-google .google-icon-wrapper {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: white;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
```
> **Google G Icon:** Use the official colored SVG `G` logo inside a white circle background, 16×16px SVG inside a 24×24 white pill. Do not use a generic "G" text.

---

### Sign Up Link

```html
<p class="signup-link">
  Don't have an account? <a href="/signup">Sign up for free</a>
</p>
```
```css
.signup-link {
  font-size: var(--text-link-sm);
  color: var(--text-secondary);
  text-align: center;
  margin: 0;
}
.signup-link a {
  color: var(--text-link);
  font-weight: var(--weight-link);
  text-decoration: none;
}
.signup-link a:hover { color: var(--text-link-hover); }
```

---

## 6. Background Doodle Illustrations

The background features academic-themed SVG line art scattered at ~4% opacity on the dark canvas. These are **decorative only** — `aria-hidden="true"`, `pointer-events: none`.

### Illustrated Elements (positions approximate):
| Element | Position | Size | Rotation |
|---------|----------|------|----------|
| Diploma scroll with ribbon | Left side, vertically centered | ~180px | slight counter-clockwise tilt |
| Lightbulb with rays | Right side, upper third | ~160px | upright |
| Atom / orbital rings | Right side, lower-center | ~200px | slight tilt |
| Geometric diamond/star | Various | ~60px | multiple instances |
| Small dots / circles | Scattered | 4–8px | — |
| Connection lines | Between elements | — | — |

### Styling:
```css
.bg-illustrations {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;
}
.bg-illustrations svg,
.bg-illustrations img {
  position: absolute;
  opacity: 0.04;
  stroke: #ffffff;
  fill: none;
  stroke-width: 1.5;
}
```

---

## 7. Responsive Behavior

```css
/* Mobile (< 480px) */
@media (max-width: 480px) {
  .card {
    padding: 40px 24px 28px;
    border-radius: 16px;
    margin: 0 16px;
    margin-top: 44px;
  }
  .card-header h1 {
    font-size: 26px;
  }
  .lock-chip {
    width: 64px;
    height: 64px;
    top: -36px;
  }
}
```

---

## 8. Consistency Rules for All Auth Pages

Every page in the auth flow (Sign Up, Forgot Password, Reset Password, Email Confirmation) must:

1. **Use the same background** — identical dark canvas + doodles
2. **Use the same card** — same size, border-radius, glass effect, shadow, padding
3. **Use the same floating icon chip** — only the icon inside changes (e.g., envelope for Forgot Password, lock-open for Reset)
4. **Use the same input component** — same height, border-radius, background, focus styles
5. **Use the same button components** — same height, border-radius, colors, hover states
6. **Use the same typography tokens** — no custom font sizes per page
7. **Use the same footer chrome** — "← BACK TO HOME" link, "N" avatar, star icon

### Auth Page Icon Map:
| Page | Icon in Chip |
|------|-------------|
| Login | 🔒 Lock (closed) |
| Sign Up | ✨ Sparkle / User-plus |
| Forgot Password | ✉️ Envelope |
| Reset Password | 🔓 Lock (open) |
| Email Confirmation | ✅ Check circle |

---

## 9. Accessibility

- All inputs must have explicit `<label>` elements linked via `for`/`id`
- Buttons must have visible focus ring: `outline: 2px solid rgba(255,255,255,0.4); outline-offset: 2px;`
- Color contrast: all text passes WCAG AA (white text on dark bg is inherently compliant)
- Background illustrations: `aria-hidden="true"` on all decorative SVGs
- Password field: include show/hide toggle (eye icon) for usability
- Error states: add `border-color: #FF6B6B` on input + error message text below field

---

## 10. Tailwind CSS Reference (if using Tailwind)

Map the above tokens to Tailwind classes for faster implementation:

```
bg-page         → bg-[#1a1a1a]
card-bg         → bg-[rgba(38,38,38,0.92)] backdrop-blur-xl
card-border     → border border-[rgba(255,255,255,0.08)]
card-shadow     → shadow-[0_24px_60px_rgba(0,0,0,0.55)]
input-bg        → bg-[rgba(50,50,50,0.80)]
input-border    → border border-[rgba(255,255,255,0.10)]
btn-primary-bg  → bg-[rgba(68,68,68,0.90)]
text-primary    → text-white
text-secondary  → text-white/55
text-muted      → text-white/35
border-radius   → rounded-[10px] (inputs, buttons), rounded-[20px] (card)
```

---

## 11. File Reference for Implementation

Place the login page at:
```
src/
  app/
    (auth)/
      login/
        page.tsx       ← Login page
      signup/
        page.tsx       ← Must match this design spec
      forgot-password/
        page.tsx       ← Must match this design spec
  components/
    auth/
      AuthCard.tsx     ← Reusable card wrapper (chip icon, card bg, footer)
      AuthInput.tsx    ← Reusable input with icon slots
      AuthButton.tsx   ← Primary and Google button variants
```

`AuthCard.tsx` should accept:
- `icon` prop — SVG icon to show in the floating chip
- `title` prop — heading text
- `subtitle` prop — subheading text
- `children` — form contents

This ensures pixel-perfect consistency across all auth pages without duplicating the card/background/footer on every page.

---

*Last updated: June 2026 — Derived from approved login page screenshot.*
