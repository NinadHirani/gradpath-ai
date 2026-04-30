'use client';

import React from 'react';
import { buttonStyles, cn } from '@/lib/design-system';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'gradient' | 'small';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  children: React.ReactNode;
}

/**
 * Reusable Button Component - Manus Design System
 *
 * Usage:
 * <Button>Click me</Button>
 * <Button variant="secondary">Cancel</Button>
 * <Button variant="gradient" loading>Processing...</Button>
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      loading = false,
      disabled = false,
      className,
      children,
      ...props
    },
    ref
  ) => {
    const baseClass = buttonStyles[variant];
    const finalClass = cn(
      baseClass,
      loading && 'opacity-70 cursor-not-allowed',
      disabled && 'opacity-50 cursor-not-allowed',
      className
    );

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={finalClass}
        {...props}
      >
        {loading ? (
          <div className="flex items-center gap-2">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
            <span>{children}</span>
          </div>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
