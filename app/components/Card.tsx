'use client';

import React from 'react';
import { cardStyles, cn } from '@/lib/design-system';

type CardVariant = 'base' | 'hover' | 'elevated' | 'premium';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  children: React.ReactNode;
}

/**
 * Reusable Card Component - Manus Design System
 *
 * Usage:
 * <Card>Card content</Card>
 * <Card variant="premium">Premium content</Card>
 * <Card variant="hover">Hoverable card</Card>
 */
export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ variant = 'base', className, children, ...props }, ref) => {
    const baseClass = cardStyles[variant];
    const finalClass = cn(baseClass, className);

    return (
      <div ref={ref} className={finalClass} {...props}>
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';

export default Card;
