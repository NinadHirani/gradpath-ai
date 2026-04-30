"use client";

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
  const hasCards = cardsDue > 0;
  const topicsDisplay = dueTopics.slice(0, 3).join(", ");
  const moreTopics = dueTopics.length > 3 ? ` +${dueTopics.length - 3} more` : "";

  return (
    <div
      className={`rounded-[10px] border p-6 transition-all duration-300 ${
        hasCards
          ? "border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.1)] shadow-sm"
          : "border-[var(--border-subtle)] bg-[var(--bg-secondary)]"
      }`}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-sm font-medium text-[var(--text-secondary)]">Spaced Review Queue</h3>
          </div>

          <p className="mb-2 text-3xl font-bold text-[var(--text-primary)]">
            {cardsDue}
            <span className="ml-1 text-sm font-normal text-[var(--text-secondary)]">
              {cardsDue === 1 ? "card" : "cards"} due
            </span>
          </p>

          {hasCards && topicsDisplay && (
            <p className="mb-4 text-sm text-[var(--text-secondary)]">
              <span className="font-medium">Topics:</span> {topicsDisplay}
              {moreTopics && <span className="text-[var(--text-tertiary)]">{moreTopics}</span>}
            </p>
          )}

          {nextReviewAt && hasCards && (
            <p className="text-xs text-[var(--text-tertiary)]">
              Next review in: {formatTimeUntil(nextReviewAt)}
            </p>
          )}

          {!hasCards && (
            <p className="text-sm text-[var(--text-secondary)]">
              No flashcards due right now. Great job staying on top of your review schedule.
            </p>
          )}
        </div>

        {hasCards && (
          <div className="ml-4">
            <button
              onClick={onStartReview}
              className="whitespace-nowrap rounded-[6px] bg-[var(--accent-amber)] px-4 py-2 font-medium text-white transition-colors duration-200 hover:brightness-110"
            >
              Start Review
            </button>
          </div>
        )}
      </div>

      {hasCards && (
        <div className="mt-4 border-t border-[rgba(245,158,11,0.25)] pt-4">
          <div className="text-xs text-[var(--text-tertiary)]">
            Pro tip: Review now to strengthen your memory using spaced repetition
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
      <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4">
        <p className="mb-1 text-xs font-medium text-[var(--text-secondary)]">Total Cards</p>
        <p className="text-2xl font-bold text-[var(--text-primary)]">{total}</p>
      </div>

      {/* Due Today */}
      <div className={`rounded-[10px] border p-4 ${
        due > 0
          ? "border-[rgba(245,158,11,0.35)] bg-[rgba(245,158,11,0.1)]"
          : "border-[rgba(34,197,94,0.35)] bg-[rgba(34,197,94,0.1)]"
      }`}>
        <p className="mb-1 text-xs font-medium text-[var(--text-secondary)]">Due Today</p>
        <p className={`text-2xl font-bold ${
          due > 0 ? "text-[var(--accent-amber)]" : "text-[var(--accent-green)]"
        }`}>
          {due}
        </p>
      </div>

      {/* Reviewed Today */}
      <div className="rounded-[10px] border border-[rgba(16,163,249,0.28)] bg-[rgba(16,163,249,0.1)] p-4">
        <p className="mb-1 text-xs font-medium text-[var(--text-secondary)]">Reviewed Today</p>
        <p className="text-2xl font-bold text-[var(--accent-blue)]">{reviewed}</p>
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
