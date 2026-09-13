'use client';

import React from 'react';
import { inputStyles, cn } from '@/lib/design-system';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  label?: string;
  helperText?: string;
}

/**
 * Reusable Input Component - Manus Design System
 *
 * Usage:
 * <Input placeholder="Enter text" />
 * <Input label="Email" type="email" />
 * <Input error helperText="This field is required" />
 */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ error = false, label, helperText, className, ...props }, ref) => {
    const baseClass = error ? inputStyles.error : inputStyles.base;
    const finalClass = cn(baseClass, 'min-h-[44px]', className);

    return (
      <div className="flex flex-col gap-2">
        {label && (
          <label className="text-sm font-medium text-[var(--text-primary)]">
            {label}
          </label>
        )}
        <input ref={ref} className={finalClass} {...props} />
        {helperText && (
          <span
            className={cn(
              'text-xs',
              error ? 'text-accent-red' : 'text-text-tertiary'
            )}
          >
            {helperText}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
