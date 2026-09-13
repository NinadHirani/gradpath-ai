import React from "react";
import { AlertCircle, RotateCcw } from "lucide-react";

interface ErrorCardProps {
  message: string;
  onRetry?: () => void;
}

export default function ErrorCard({ message, onRetry }: ErrorCardProps) {
  return (
    <div className="flex flex-col items-center justify-center p-6 text-center rounded-xl border border-[rgba(239,68,68,0.2)] bg-[rgba(239,68,68,0.05)] text-[var(--accent-red)] max-w-md mx-auto">
      <AlertCircle className="w-10 h-10 mb-3" />
      <h3 className="font-semibold mb-1">Failed to load content</h3>
      <p className="text-xs text-[var(--text-secondary)] mb-4">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-subtle)] hover:border-[var(--border-default)] transition text-sm font-medium text-[var(--text-primary)] cursor-pointer active:scale-[0.98]"
        >
          <RotateCcw className="w-4 h-4" />
          Try Again
        </button>
      )}
    </div>
  );
}
