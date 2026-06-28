# GradPath AI — Collapsible Sidebar Implementation Spec

## Overview

Replace the current left sidebar with a **hover-to-expand collapsible sidebar** that:
- Collapses to **64px** (icons only) by default
- Expands to **220px** on mouse hover
- Keeps the **GradPath AI logo completely unchanged** — transparent background, existing SVG/image asset as-is
- Smooth **280ms cubic-bezier transition**

---

## Visual Reference

| State | Width | Shows |
|-------|-------|-------|
| Collapsed | 64px | Icons only, logo icon only |
| Expanded (hover) | 220px | Icons + labels + section headers |

---

## File Changes Required

### 1. `components/layout/Sidebar.tsx` (or your current sidebar file)

Replace the entire sidebar component with the following structure:

```tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image"; // keep your existing logo import

export default function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    { href: "/", label: "Home", icon: "home" },
    { href: "/dashboard", label: "Academic Dashboard", icon: "chart-bar" },
    { href: "/career", label: "Career Simulator", icon: "briefcase" },
    { href: "/pyq", label: "PYQ Hub", icon: "file-text" },
    { href: "/copilot", label: "Academic Copilot", icon: "robot" },
    { href: "/gpt-lab", label: "Mini GPT Lab", icon: "cpu" },
  ];

  const userItems = [
    { href: "/teachers", label: "For Teachers", icon: "school" },
    { href: "/recruiters", label: "For Recruiters", icon: "users" },
  ];

  const bottomItems = [
    { href: "/pricing", label: "Pricing", icon: "credit-card" },
    { href: "/about", label: "About", icon: "info-circle", badge: "1" },
  ];

  return (
    <aside className="sidebar-shell group">
      {/* ── Logo ── keep existing logo, just wrap it */}
      <div className="sidebar-logo">
        {/* YOUR EXISTING LOGO COMPONENT — DO NOT CHANGE */}
        <Image
          src="/your-logo.svg"         // ← keep your current src
          alt="GradPath AI"
          width={32}
          height={32}
          className="logo-icon flex-shrink-0"
          priority
        />
        {/* Logo wordmark — hidden when collapsed */}
        <span className="logo-wordmark">
          GradPath <strong>AI</strong>
        </span>
      </div>

      {/* ── Primary nav ── */}
      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <SidebarItem key={item.href} {...item} active={pathname === item.href} />
        ))}
      </nav>

      {/* ── Section: Users ── */}
      <div className="sidebar-section-label">Users</div>
      <nav className="sidebar-nav">
        {userItems.map((item) => (
          <SidebarItem key={item.href} {...item} active={pathname === item.href} />
        ))}
      </nav>

      {/* ── Bottom items ── */}
      <div className="sidebar-divider" />
      <nav className="sidebar-nav">
        {bottomItems.map((item) => (
          <SidebarItem key={item.href} {...item} active={pathname === item.href} />
        ))}
      </nav>

      {/* ── Profile slot ── */}
      <div className="sidebar-bottom">
        <SidebarItem href="/profile" label="Your profile" icon="user-circle" active={false} />
      </div>
    </aside>
  );
}

function SidebarItem({
  href,
  label,
  icon,
  active,
  badge,
}: {
  href: string;
  label: string;
  icon: string;
  active: boolean;
  badge?: string;
}) {
  return (
    <Link href={href} className={`sidebar-item ${active ? "active" : ""}`}>
      <i className={`ti ti-${icon} sidebar-icon`} aria-hidden="true" />
      <span className="sidebar-label">{label}</span>
      {badge && <span className="sidebar-badge">{badge}</span>}
    </Link>
  );
}
```

---

### 2. `styles/sidebar.css` (or add to your global CSS / Tailwind layer)

```css
/* ── Shell ── */
.sidebar-shell {
  position: relative;
  width: 64px;
  height: 100vh;
  background: rgba(18, 18, 20, 0.92);
  border-right: 0.5px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 16px 0;
  overflow: hidden;
  transition: width 0.28s cubic-bezier(0.4, 0, 0.2, 1);
  flex-shrink: 0;
  z-index: 50;
}

/* Expand on hover */
.sidebar-shell:hover {
  width: 220px;
}

/* ── Logo row ── */
.sidebar-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 16px 20px 16px;
  width: 100%;
  overflow: hidden;
  white-space: nowrap;
  border-bottom: 0.5px solid rgba(255, 255, 255, 0.07);
  margin-bottom: 8px;
}

/* CRITICAL: logo icon stays transparent — no background added */
.sidebar-logo .logo-icon {
  flex-shrink: 0;
  background: transparent !important;
  border-radius: 0 !important;
  /* Width/height controlled by your existing Image props */
}

.sidebar-logo .logo-wordmark {
  font-size: 15px;
  font-weight: 500;
  color: #fff;
  white-space: nowrap;
  opacity: 0;
  transition: opacity 0.18s ease 0.05s;
}

.sidebar-shell:hover .logo-wordmark {
  opacity: 1;
}

/* ── Nav items ── */
.sidebar-nav {
  width: 100%;
}

.sidebar-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 16px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  white-space: nowrap;
  text-decoration: none;
  transition: background 0.15s ease;
  color: inherit;
}

.sidebar-item:hover {
  background: rgba(255, 255, 255, 0.07);
}

.sidebar-item.active {
  background: rgba(124, 111, 247, 0.15);
}

/* Left accent bar for active */
.sidebar-item.active::before {
  content: "";
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 20px;
  background: #7c6ff7;
  border-radius: 0 2px 2px 0;
}

/* ── Icons ── */
.sidebar-icon {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 17px;
  color: rgba(255, 255, 255, 0.5);
  transition: color 0.15s ease;
}

.sidebar-item:hover .sidebar-icon {
  color: rgba(255, 255, 255, 0.9);
}

.sidebar-item.active .sidebar-icon {
  color: #a89af8;
}

/* ── Labels ── */
.sidebar-label {
  font-size: 13.5px;
  font-weight: 400;
  color: rgba(255, 255, 255, 0.55);
  opacity: 0;
  transition: opacity 0.18s ease 0.06s;
  white-space: nowrap;
  flex: 1;
}

.sidebar-shell:hover .sidebar-label {
  opacity: 1;
}

.sidebar-item:hover .sidebar-label {
  color: rgba(255, 255, 255, 0.85);
}

.sidebar-item.active .sidebar-label {
  color: #a89af8;
  font-weight: 500;
}

/* ── Section label ── */
.sidebar-section-label {
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.28);
  text-transform: uppercase;
  padding: 14px 20px 4px 20px;
  white-space: nowrap;
  opacity: 0;
  height: 0;
  overflow: hidden;
  transition: opacity 0.15s ease, height 0.2s ease;
  width: 100%;
}

.sidebar-shell:hover .sidebar-section-label {
  opacity: 1;
  height: 28px;
}

/* ── Divider ── */
.sidebar-divider {
  width: calc(100% - 32px);
  margin: 6px 16px;
  height: 0.5px;
  background: rgba(255, 255, 255, 0.07);
}

/* ── Badge ── */
.sidebar-badge {
  font-size: 10px;
  font-weight: 500;
  background: rgba(226, 75, 74, 0.2);
  color: #f09595;
  border-radius: 10px;
  padding: 2px 6px;
  opacity: 0;
  transition: opacity 0.18s ease 0.06s;
  flex-shrink: 0;
}

.sidebar-shell:hover .sidebar-badge {
  opacity: 1;
}

/* ── Profile / bottom slot ── */
.sidebar-bottom {
  margin-top: auto;
  width: 100%;
  border-top: 0.5px solid rgba(255, 255, 255, 0.07);
  padding-top: 8px;
}
```

---

### 3. Layout wrapper (`app/layout.tsx` or `_app.tsx`)

Ensure the sidebar and main content sit side by side:

```tsx
<div style={{ display: "flex", minHeight: "100vh" }}>
  <Sidebar />
  <main style={{ flex: 1, overflow: "auto" }}>
    {children}
  </main>
</div>
```

---

### 4. Tabler Icons — install if not already present

The sidebar uses [Tabler Icons](https://tabler.io/icons) icon font.

```bash
npm install @tabler/icons-webfont
```

Then import once in your global CSS or `_app.tsx`:

```css
@import "@tabler/icons-webfont/tabler-icons.min.css";
```

---

## Logo Rules — DO NOT change these

| Rule | Detail |
|------|--------|
| Background | `transparent` — no color, no rounded box behind it |
| Border radius | `0` — no rounding on the logo container |
| Size | Keep your existing `width` / `height` props |
| Asset | Keep your existing `/your-logo.svg` or `<YourLogoComponent />` |
| Hover effect | None — logo does not animate or change on hover |

If your logo is currently a React component (e.g. `<GradPathLogo />`), slot it in place of the `<Image>` tag. Just make sure the wrapper div `.sidebar-logo` does **not** add any background to it.

---

## Checklist for Developer

- [ ] Replace sidebar component file with new `Sidebar.tsx`
- [ ] Update nav item `href` values to match your actual routes
- [ ] Add `sidebar.css` styles (or merge into Tailwind `@layer components`)
- [ ] Update layout file to use `flex` row wrapper
- [ ] Install Tabler Icons webfont and import globally
- [ ] Verify logo renders with transparent background in both collapsed and expanded states
- [ ] Test hover expand/collapse on desktop
- [ ] Confirm active route highlighting works with `usePathname()`
- [ ] Check `overflow: hidden` on sidebar doesn't clip tooltips you may need later

---

## Notes

- The sidebar width transition is on the **shell element only** — no JS needed for the expand/collapse, pure CSS hover.
- If you need a **pinned/locked open** state (e.g. a toggle button), add a `data-pinned` attribute and mirror the `:hover` CSS rules for `[data-pinned="true"]`.
- Mobile: at `< 768px` you may want to hide the sidebar entirely and use a bottom nav or a hamburger drawer instead. That is out of scope for this spec.
