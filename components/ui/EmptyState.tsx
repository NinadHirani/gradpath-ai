"use client";

import React from "react";
import { Ghost } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
  className = "",
}) => {
  return (
    <div className={`p-6 md:p-8 rounded-xl border-2 border-dashed border-[var(--color-hairline-strong)] bg-[var(--color-surface-card)] flex flex-col items-center text-center gap-4 ${className}`}>
      <div className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-[var(--color-surface-strong)] flex items-center justify-center text-[var(--color-muted)]">
        {icon || <Ghost className="w-7 h-7 md:w-8 md:h-8" />}
      </div>
      <div>
        <h3 className="text-lg md:text-xl font-bold text-[var(--color-ink)]">{title}</h3>
        <p className="text-sm text-[var(--color-body)] mt-1.5 max-w-sm mx-auto leading-relaxed">{description}</p>
      </div>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
};
