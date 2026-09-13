"use client";

import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

interface ErrorCardProps {
  message: string;
  onRetry?: () => void;
  className?: string;
}

export const ErrorCard: React.FC<ErrorCardProps> = ({
  message,
  onRetry,
  className = "",
}) => {
  return (
    <div className={`p-6 rounded-xl border border-[rgba(239,68,68,0.25)] bg-[rgba(239,68,68,0.06)] flex flex-col items-center text-center gap-4 ${className}`}>
      <div className="w-12 h-12 rounded-full bg-[rgba(239,68,68,0.12)] flex items-center justify-center text-[var(--color-error)]">
        <AlertCircle className="w-6 h-6 text-[var(--color-error)]" />
      </div>
      <div>
        <h3 className="text-lg font-semibold text-[var(--color-ink)]">Something went wrong</h3>
        <p className="text-sm text-[var(--color-body)] mt-1">{message}</p>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 bg-[var(--color-error)] text-white rounded-xl hover:opacity-90 transition-all text-sm font-medium cursor-pointer shadow-sm active:scale-[0.98]"
        >
          <RefreshCw className="w-4 h-4" />
          Try Again
        </button>
      )}
    </div>
  );
};
