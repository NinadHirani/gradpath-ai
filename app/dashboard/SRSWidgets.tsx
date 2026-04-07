"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { SRSItem } from "@/lib/srs-engine";

interface SRSDueCardProps {
  cardsDue: number;
  nextReviewAt?: string;
  dueTopics: string[];
  onStartReview?: () => void;
}

/**
 * SRS Due Card Widget
 * Shows number of flashcards due for review today
 * Displays next topics to review
 */
export function SRSDueCard({
  cardsDue,
  nextReviewAt,
  dueTopics,
  onStartReview,
}: SRSDueCardProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const hasCards = cardsDue > 0;
  const topicsDisplay = dueTopics.slice(0, 3).join(", ");
  const moreTopics = dueTopics.length > 3 ? ` +${dueTopics.length - 3} more` : "";

  return (
    <div
      className={`rounded-lg border-2 p-6 transition-all duration-300 ${
        hasCards
          ? "bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200 shadow-sm"
          : "bg-slate-50 border-slate-200"
      }`}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl">🔄</span>
            <h3 className="text-sm font-medium text-slate-600">Spaced Review Queue</h3>
          </div>

          <p className="text-3xl font-bold text-slate-900 mb-2">
            {cardsDue}
            <span className="text-sm text-slate-600 font-normal ml-1">
              {cardsDue === 1 ? "card" : "cards"} due
            </span>
          </p>

          {hasCards && topicsDisplay && (
            <p className="text-sm text-slate-700 mb-4">
              <span className="font-medium">Topics:</span> {topicsDisplay}
              {moreTopics && <span className="text-slate-500">{moreTopics}</span>}
            </p>
          )}

          {nextReviewAt && hasCards && (
            <p className="text-xs text-slate-500">
              Next review in: {formatTimeUntil(nextReviewAt)}
            </p>
          )}

          {!hasCards && (
            <p className="text-sm text-slate-600">
              No flashcards due right now. Great job staying on top of your review schedule! 🎉
            </p>
          )}
        </div>

        {hasCards && (
          <div className="ml-4">
            <button
              onClick={onStartReview}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-medium rounded-lg transition-colors duration-200 whitespace-nowrap"
            >
              Start Review
            </button>
          </div>
        )}
      </div>

      {hasCards && (
        <div className="mt-4 pt-4 border-t border-amber-200">
          <div className="text-xs text-slate-600">
            💡 Pro tip: Review now to strengthen your memory using spaced repetition
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * SRS Summary Stats
 * Shows overall SRS health
 */
export function SRSSummaryStats({
  totalCards: total,
  dueToday: due,
  reviewedToday: reviewed,
}: {
  totalCards: number;
  dueToday: number;
  reviewedToday: number;
}) {
  return (
    <div className="grid grid-cols-3 gap-4">
      {/* Total Cards */}
      <div className="rounded-lg bg-slate-100 p-4 border border-slate-200">
        <p className="text-xs font-medium text-slate-600 mb-1">Total Cards</p>
        <p className="text-2xl font-bold text-slate-900">{total}</p>
      </div>

      {/* Due Today */}
      <div className={`rounded-lg p-4 border-2 ${
        due > 0
          ? "bg-amber-50 border-amber-200"
          : "bg-green-50 border-green-200"
      }`}>
        <p className="text-xs font-medium text-slate-600 mb-1">Due Today</p>
        <p className={`text-2xl font-bold ${
          due > 0 ? "text-amber-700" : "text-green-700"
        }`}>
          {due}
        </p>
      </div>

      {/* Reviewed Today */}
      <div className="rounded-lg bg-blue-50 p-4 border border-blue-200">
        <p className="text-xs font-medium text-slate-600 mb-1">Reviewed Today</p>
        <p className="text-2xl font-bold text-blue-700">{reviewed}</p>
      </div>
    </div>
  );
}

/**
 * Helper: Format time until next review
 */
function formatTimeUntil(dateString: string): string {
  const now = new Date();
  const target = new Date(dateString);
  const diff = target.getTime() - now.getTime();

  if (diff <= 0) return "Now!";
  if (diff < 60 * 1000) return "< 1 minute";
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / (60 * 1000))} minutes`;
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / (60 * 60 * 1000))} hours`;

  return `${Math.floor(diff / (24 * 60 * 60 * 1000))} days`;
}
