/**
 * Editorial Design System — Tailwind Class Constants
 *
 * Uses CSS custom properties for theme-aware styling.
 * Buttons use pill radius, cards use rounded-xl, inputs use rounded-md.
 */

// ============================================
// CARDS
// ============================================

export const cardStyles = {
  base: 'rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface-card)] p-6 transition-all duration-300',
  hover: 'rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface-card)] p-6 transition-all duration-300 hover:border-[var(--color-hairline-strong)] hover:shadow-[var(--shadow-hover)] hover:translate-y-[-2px]',
  elevated: 'rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface-card)] p-6 shadow-[var(--shadow-sm)] transition-all duration-300',
  premium: 'rounded-xl border border-[var(--color-hairline)] bg-[var(--color-surface-card)] p-6 transition-all duration-300 hover:border-[var(--color-hairline-strong)] hover:shadow-[var(--shadow-hover)] hover:translate-y-[-2px]',
};

// ============================================
// ============================================
// BUTTONS
// ============================================

export const buttonStyles = {
  primary: 'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-200 bg-[var(--color-primary)] text-[var(--color-on-primary)] px-5 py-2.5 hover:bg-[var(--color-primary-active)] active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed',
  secondary: 'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-200 bg-transparent border border-[var(--color-hairline)] text-[var(--color-body)] px-5 py-2.5 hover:bg-[var(--color-surface-strong)] hover:border-[var(--color-hairline-strong)] hover:text-[var(--color-ink)] disabled:opacity-50 disabled:cursor-not-allowed',
  ghost: 'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-200 bg-transparent border-0 text-[var(--color-body)] px-5 py-2.5 hover:bg-[var(--color-surface-strong)] hover:text-[var(--color-ink)] disabled:opacity-50 disabled:cursor-not-allowed',
  gradient: 'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-200 bg-[var(--color-primary)] text-[var(--color-on-primary)] px-5 py-2.5 shadow-[var(--shadow-sm)] hover:bg-[var(--color-primary-active)] active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed',
  small: 'inline-flex items-center justify-center gap-1 rounded-lg font-medium transition-all duration-200 bg-[var(--color-primary)] text-[var(--color-on-primary)] px-3.5 py-1.5 text-sm hover:bg-[var(--color-primary-active)] active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed',
};

// ============================================
// INPUTS & FORMS
// ============================================

export const inputStyles = {
  base: 'w-full rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface-card)] px-4 py-2.5 text-[var(--color-ink)] font-normal outline-none transition-all duration-200 focus:border-[var(--color-ink)] focus:shadow-[0_0_0_2px_var(--color-hairline-strong)] placeholder:text-[var(--color-muted-soft)]',
  error: 'w-full rounded-lg border border-red-500 bg-[var(--color-surface-card)] px-4 py-2.5 text-[var(--color-ink)] font-normal outline-none transition-all duration-200 focus:border-red-500 focus:shadow-[0_0_0_2px_rgba(239,68,68,0.12)] placeholder:text-[var(--color-muted-soft)]',
  disabled: 'w-full rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface-strong)] px-4 py-2.5 text-[var(--color-muted-soft)] font-normal outline-none cursor-not-allowed opacity-60',
};

export const textareaStyles = {
  base: 'w-full rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface-card)] px-4 py-2.5 text-[var(--color-ink)] font-normal outline-none transition-all duration-200 focus:border-[var(--color-ink)] focus:shadow-[0_0_0_2px_var(--color-hairline-strong)] placeholder:text-[var(--color-muted-soft)] resize-none',
  error: 'w-full rounded-lg border border-red-500 bg-[var(--color-surface-card)] px-4 py-2.5 text-[var(--color-ink)] font-normal outline-none transition-all duration-200 focus:border-red-500 focus:shadow-[0_0_0_2px_rgba(239,68,68,0.12)] placeholder:text-[var(--color-muted-soft)] resize-none',
};

// ============================================
// MODALS & OVERLAYS
// ============================================

export const modalStyles = {
  overlay: 'fixed inset-0 bg-black/30 backdrop-blur-sm z-40',
  content: 'rounded-2xl border border-[var(--color-hairline)] bg-[var(--color-surface-card)] p-6 shadow-[var(--shadow-lg)]',
  contentLarge: 'rounded-2xl border border-[var(--color-hairline)] bg-[var(--color-surface-card)] p-8 shadow-[var(--shadow-lg)] max-w-2xl w-full',
  header: 'flex items-center justify-between mb-4',
  title: 'text-xl font-semibold text-[var(--color-ink)]',
  body: 'text-[var(--color-body)] text-sm leading-relaxed',
  footer: 'flex items-center gap-3 justify-end mt-6 pt-4 border-t border-[var(--color-hairline)]',
};

// ============================================
// BADGES & LABELS
// ============================================

export const badgeStyles = {
  blue: 'inline-block px-2.5 py-1 text-xs font-medium rounded-md bg-[var(--color-surface-strong)] text-[var(--color-body-strong)] border border-[var(--color-hairline)]',
  purple: 'inline-block px-2.5 py-1 text-xs font-medium rounded-md bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-700',
  green: 'inline-block px-2.5 py-1 text-xs font-medium rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-700',
  amber: 'inline-block px-2.5 py-1 text-xs font-medium rounded-md bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-700',
  red: 'inline-block px-2.5 py-1 text-xs font-medium rounded-md bg-red-50 text-red-700 border border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-700',
};

// ============================================
// LINKS & TEXT
// ============================================

export const linkStyles = {
  primary: 'text-[var(--color-ink)] hover:text-[var(--color-primary-active)] transition-colors duration-200 underline underline-offset-2',
  secondary: 'text-[var(--color-body)] hover:text-[var(--color-ink)] transition-colors duration-200',
};

export const textStyles = {
  h1: 'font-[var(--font-display)] text-4xl font-normal text-[var(--color-ink)]',
  h2: 'font-[var(--font-display)] text-2xl font-normal text-[var(--color-ink)]',
  h3: 'text-xl font-semibold text-[var(--color-ink)]',
  h4: 'text-lg font-medium text-[var(--color-ink)]',
  body: 'text-base font-normal text-[var(--color-body)]',
  small: 'text-sm font-normal text-[var(--color-body)]',
  tiny: 'text-xs font-normal text-[var(--color-muted)]',
};

// ============================================
// CONTAINER & LAYOUT
// ============================================

export const layoutStyles = {
  container: 'w-full max-w-[var(--container-max-width)] mx-auto px-6',
  containerPadded: 'w-full max-w-[var(--container-max-width)] mx-auto px-6 py-8',
  flexCenter: 'flex items-center justify-center',
  flexBetween: 'flex items-center justify-between',
  gridAuto: 'grid grid-cols-auto-fill gap-4',
};

// ============================================
// UTILITY HELPERS
// ============================================

/**
 * Merges multiple class strings safely, removing duplicates
 */
export const cn = (...classes: (string | undefined | null | false)[]): string => {
  return classes
    .filter((c) => typeof c === 'string' && c.length > 0)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Conditionally applies classes
 */
export const conditionalClass = (
  condition: boolean,
  trueClass: string,
  falseClass?: string
): string => {
  return condition ? trueClass : falseClass || '';
};
