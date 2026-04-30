# Manus Design System for AI Academic Strategist

## 1. Core Philosophy
The Manus frontend style is characterized by:
- **Clean, minimalist aesthetics**: High signal-to-noise ratio, avoiding unnecessary borders and heavy backgrounds.
- **Consistent alignment**: Elements should align to a strict grid system, with consistent padding and margins.
- **Subtle interactions**: Hover states and transitions should be smooth and purposeful, not distracting.
- **Typography-driven hierarchy**: Using font weight, size, and color to establish clear visual hierarchy rather than relying solely on structural elements.
- **Light/Dark mode harmony**: Colors should be carefully chosen to work well in both modes, though the default is a refined dark theme.

## 2. Design Tokens

### Colors
- **Backgrounds**:
  - Primary: `#0a0a0a` (Deepest background)
  - Secondary: `#171717` (Cards, sidebars)
  - Tertiary: `#1f1f1f` (Hover states, active elements)
  - Elevated: `#262626` (Modals, popovers)
- **Text**:
  - Primary: `#fafafa` (Headings, main content)
  - Secondary: `#a3a3a3` (Subtitles, metadata)
  - Tertiary: `#737373` (Placeholders, disabled text)
- **Accents**:
  - Primary Accent: `#10a3f9` (Manus Blue)
  - Secondary Accent: `#a855f7` (Purple)
  - Success: `#22c55e` (Green)
  - Warning: `#f59e0b` (Amber)
  - Error: `#ef4444` (Red)
- **Borders**:
  - Subtle: `#2a2a2a`
  - Default: `#3f3f3f`
  - Hover: `#525252`

### Typography
- **Font Family**: Inter (sans-serif) for UI, JetBrains Mono for code.
- **Scale**:
  - H1: 2rem (32px), Bold
  - H2: 1.5rem (24px), Semibold
  - H3: 1.25rem (20px), Medium
  - Body: 1rem (16px), Regular
  - Small: 0.875rem (14px), Regular
  - Tiny: 0.75rem (12px), Medium

### Spacing & Layout
- **Base Unit**: 4px (0.25rem)
- **Container**: Max-width 1200px, centered.
- **Border Radius**:
  - Small: 6px (Buttons, inputs)
  - Medium: 10px (Cards)
  - Large: 16px (Modals)

## 3. Component Guidelines

### Buttons
- **Primary**: Solid Manus Blue background, white text, no border.
- **Secondary**: Transparent background, subtle border, secondary text color. Hover: Tertiary background.
- **Ghost**: No background, no border. Hover: Tertiary background.

### Cards
- Background: Secondary (`#171717`)
- Border: 1px solid Subtle (`#2a2a2a`)
- Border Radius: Medium (10px)
- Padding: 1.5rem (24px)
- Hover: Border changes to Default (`#3f3f3f`), slight transform (`translateY(-2px)`).

### Inputs
- Background: `#0e0e0e`
- Border: 1px solid Subtle (`#2a2a2a`)
- Focus: Border changes to Primary Accent (`#10a3f9`), subtle box-shadow.

## 4. Alignment & Consistency Rules
1. **Remove Inline Styles**: All inline styles (e.g., `style={{ padding: '0.5rem 1rem' }}`) must be moved to CSS classes or Tailwind utility classes.
2. **Standardize Tailwind Usage**: If using Tailwind, stick to it consistently. Do not mix custom CSS classes (like `.card-premium`) with Tailwind utilities (`bg-card rounded-2xl`) in the same component unless strictly necessary.
3. **Consistent Spacing**: Use standard spacing tokens (e.g., `gap-4`, `p-6`, `mb-8`) instead of arbitrary values.
4. **Unified Modals**: All modals must use the same overlay background (`bg-black/50 backdrop-blur-sm`) and container styling (`bg-elevated border border-subtle rounded-lg shadow-xl`).
5. **Header/Navigation**: Ensure the header is consistent across all pages. Remove duplicate headers (e.g., in `app/about/page.tsx`).
