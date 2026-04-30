/**
 * Manus Design System - Tailwind Class Constants
 *
 * Centralized location for common design patterns and component styles.
 * Use these constants to ensure consistency across components.
 */

// ============================================
// CARDS
// ============================================

export const cardStyles = {
  base: 'rounded-md border border-border-subtle bg-bg-secondary p-6 transition-all duration-300',
  hover: 'rounded-md border border-border-subtle bg-bg-secondary p-6 transition-all duration-300 hover:border-border-default hover:shadow-glow-blue hover:translate-y-[-2px]',
  elevated: 'rounded-md border border-border-subtle bg-bg-elevated p-6 transition-all duration-300',
  premium: 'rounded-lg border border-border-subtle bg-bg-secondary/60 backdrop-blur-sm p-6 transition-all duration-300 hover:border-accent-blue hover:shadow-glow-blue hover:translate-y-[-2px]',
};

// ============================================
// BUTTONS
// ============================================

export const buttonStyles = {
  primary: 'inline-flex items-center justify-center gap-2 rounded-sm font-medium transition-all duration-200 bg-accent-blue text-white px-4 py-2 hover:brightness-110 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed',
  secondary: 'inline-flex items-center justify-center gap-2 rounded-sm font-medium transition-all duration-200 bg-transparent border border-border-subtle text-text-secondary px-4 py-2 hover:bg-bg-tertiary hover:border-border-default hover:text-text-primary disabled:opacity-50 disabled:cursor-not-allowed',
  ghost: 'inline-flex items-center justify-center gap-2 rounded-sm font-medium transition-all duration-200 bg-transparent border-0 text-text-secondary px-4 py-2 hover:bg-bg-tertiary hover:text-text-primary disabled:opacity-50 disabled:cursor-not-allowed',
  gradient: 'inline-flex items-center justify-center gap-2 rounded-sm font-medium transition-all duration-200 bg-gradient-primary text-white px-4 py-2 shadow-glow-blue hover:shadow-[0_0_24px_rgba(16,163,249,0.4)] hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed',
  small: 'inline-flex items-center justify-center gap-1 rounded-sm font-medium transition-all duration-200 bg-accent-blue text-white px-3 py-1.5 text-sm hover:brightness-110 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed',
};

// ============================================
// INPUTS & FORMS
// ============================================

export const inputStyles = {
  base: 'w-full rounded-sm border border-border-subtle bg-bg-input px-3 py-2 text-text-primary font-medium outline-none transition-all duration-200 focus:border-accent-blue focus:shadow-[0_0_0_3px_rgba(16,163,249,0.12)] placeholder:text-text-tertiary',
  error: 'w-full rounded-sm border border-accent-red bg-bg-input px-3 py-2 text-text-primary font-medium outline-none transition-all duration-200 focus:border-accent-red focus:shadow-[0_0_0_3px_rgba(239,68,68,0.12)] placeholder:text-text-tertiary',
  disabled: 'w-full rounded-sm border border-border-subtle bg-bg-tertiary px-3 py-2 text-text-tertiary font-medium outline-none cursor-not-allowed opacity-60',
};

export const textareaStyles = {
  base: 'w-full rounded-sm border border-border-subtle bg-bg-input px-3 py-2 text-text-primary font-medium outline-none transition-all duration-200 focus:border-accent-blue focus:shadow-[0_0_0_3px_rgba(16,163,249,0.12)] placeholder:text-text-tertiary resize-none',
  error: 'w-full rounded-sm border border-accent-red bg-bg-input px-3 py-2 text-text-primary font-medium outline-none transition-all duration-200 focus:border-accent-red focus:shadow-[0_0_0_3px_rgba(239,68,68,0.12)] placeholder:text-text-tertiary resize-none',
};

// ============================================
// MODALS & OVERLAYS
// ============================================

export const modalStyles = {
  overlay: 'fixed inset-0 bg-black/50 backdrop-blur-sm z-40',
  content: 'rounded-lg border border-border-subtle bg-bg-elevated p-6 shadow-lg',
  contentLarge: 'rounded-lg border border-border-subtle bg-bg-elevated p-8 shadow-lg max-w-2xl w-full',
  header: 'flex items-center justify-between mb-4',
  title: 'text-xl font-semibold text-text-primary',
  body: 'text-text-secondary text-sm leading-relaxed',
  footer: 'flex items-center gap-3 justify-end mt-6 pt-4 border-t border-border-subtle',
};

// ============================================
// BADGES & LABELS
// ============================================

export const badgeStyles = {
  blue: 'inline-block px-2 py-1 text-xs font-medium rounded-full bg-accent-blue-dim text-accent-blue border border-accent-blue/30',
  purple: 'inline-block px-2 py-1 text-xs font-medium rounded-full bg-accent-purple-dim text-accent-purple border border-accent-purple/30',
  green: 'inline-block px-2 py-1 text-xs font-medium rounded-full bg-accent-green-dim text-accent-green border border-accent-green/30',
  amber: 'inline-block px-2 py-1 text-xs font-medium rounded-full bg-amber/10 text-accent-amber border border-accent-amber/30',
  red: 'inline-block px-2 py-1 text-xs font-medium rounded-full bg-accent-red/10 text-accent-red border border-accent-red/30',
};

// ============================================
// LINKS & TEXT
// ============================================

export const linkStyles = {
  primary: 'text-accent-blue hover:text-accent-blue/80 transition-colors duration-200',
  secondary: 'text-text-secondary hover:text-text-primary transition-colors duration-200',
};

export const textStyles = {
  h1: 'text-4xl font-bold text-text-primary',
  h2: 'text-2xl font-semibold text-text-primary',
  h3: 'text-xl font-semibold text-text-primary',
  h4: 'text-lg font-medium text-text-primary',
  body: 'text-base font-medium text-text-primary',
  small: 'text-sm font-medium text-text-secondary',
  tiny: 'text-xs font-medium text-text-tertiary',
};

// ============================================
// CONTAINER & LAYOUT
// ============================================

export const layoutStyles = {
  container: 'w-full max-w-container mx-auto px-6',
  containerPadded: 'w-full max-w-container mx-auto px-6 py-8',
  flexCenter: 'flex items-center justify-center',
  flexBetween: 'flex items-center justify-between',
  gridAuto: 'grid grid-cols-auto-fill gap-4',
};

// ============================================
// UTILITY HELPERS
// ============================================

/**
 * Merges multiple class strings safely, removing duplicates
 * @param classes - Variable number of class strings
 * @returns Merged class string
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
 * @param condition - Boolean condition
 * @param trueClass - Classes to apply if condition is true
 * @param falseClass - Classes to apply if condition is false (optional)
 * @returns Conditional class string
 */
export const conditionalClass = (
  condition: boolean,
  trueClass: string,
  falseClass?: string
): string => {
  return condition ? trueClass : falseClass || '';
};
