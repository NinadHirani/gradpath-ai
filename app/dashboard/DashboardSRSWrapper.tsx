"use client";

import { SRSDueCard, SRSSummaryStats } from "./SRSWidgets";

interface DashboardSRSWrapperProps {
  cardsDueToday: number;
  nextReviewTime?: string;
  srsTopics: string[];
  totalSRSCards: number;
  reviewedToday: number;
}

export function DashboardSRSWrapper({
  cardsDueToday,
  nextReviewTime,
  srsTopics,
  totalSRSCards,
  reviewedToday,
}: DashboardSRSWrapperProps) {
  const handleStartReview = () => {
    console.log("Start review clicked - navigate to /study/flashcards");
    // In a real app: router.push('/study/flashcards');
  };

  return (
    <>
      {/* SRS Due Card - High visibility */}
      <section className="mb-8">
        <SRSDueCard
          cardsDue={cardsDueToday}
          nextReviewAt={nextReviewTime}
          dueTopics={srsTopics}
          onStartReview={handleStartReview}
        />
      </section>

      {/* SRS Summary Stats */}
      <section className="mb-8">
        <h2 className="mb-4 text-lg font-semibold text-[var(--text-primary)]">Your SRS Progress</h2>
        <SRSSummaryStats
          totalCards={totalSRSCards}
          dueToday={cardsDueToday}
          reviewedToday={reviewedToday}
        />
      </section>
    </>
  );
}
