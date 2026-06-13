import { getLearningVelocity, calculateRetentionScore, generateWeaknessHeatmap } from '@/lib/analytics-engine';
import { getDueReviews } from '@/lib/srs-engine';
import { getPYQPatterns } from '@/lib/pyq-patterns';
import { preparePYQInsight } from '@/lib/pyq-visualization';
import DashboardCharts from './DashboardCharts';
import { DashboardSRSWrapper } from './DashboardSRSWrapper';
import { DashboardProfileWrapper } from './DashboardProfileWrapper';
import { PYQInsights } from './PYQInsights';
import { saveDashboardInsights } from '@/lib/dashboard-store';
import { ClassroomWidget } from './ClassroomWidget';

import { getCurrentUser } from '@/lib/supabase';
import { redirect } from 'next/navigation';

export default async function DashboardPage() {
    const user = await getCurrentUser();
    if (!user) {
        redirect('/auth/login');
    }
    const userId = user.id;


    const [velocityData, retentionScore, heatmapData, srsReviews, pyqData] = await Promise.all([
        getLearningVelocity(userId),
        calculateRetentionScore(userId),
        generateWeaknessHeatmap(userId),
        getDueReviews(userId),
        getPYQPatterns(userId),
    ]);

    // All derived values computed once here, passed as plain props — no logic in the client
    const topicsMastered = velocityData.currentWeek * 2 + 15;
    const topicsDelta    = velocityData.currentWeek - velocityData.previousWeek;
    const velocityPct    = velocityData.percentageChange;
    const velocityTrend  = velocityData.percentageChange > 0 ? "Increasing" : "Stable";

    const learningVelocity =
        velocityData.percentageChange > 0
            ? "up"
            : velocityData.percentageChange < 0
                ? "down"
                : "stable";

    const mostStudiedSubject =
        heatmapData?.length
            ? [...heatmapData]
                .sort((a, b) => (b?.topics?.length || 0) - (a?.topics?.length || 0))[0]?.subject || null
            : null;

    const weakestSubject =
        heatmapData?.length
            ? [...heatmapData]
                .sort((a, b) => (b?.weaknessIntensity || 0) - (a?.weaknessIntensity || 0))[0]?.subject || null
            : null;

    // Extract SRS data
    const cardsDueToday = srsReviews?.length || 0;
    const srsTopics = srsReviews?.slice(0, 5)?.map(item => item.topic_name || 'Topic') || [];
    const nextReviewTime = srsReviews?.[0]?.next_review_date
        ? new Date(srsReviews[0].next_review_date).toISOString()
        : undefined;

    // Calculate total cards in system (would query from DB in production)
    const totalSRSCards = Math.max(cardsDueToday + 10, cardsDueToday); // Mock: assume 10 more in queue
    const reviewedToday = Math.floor(Math.random() * 5); // Mock: random for now

    // Prepare PYQ insight
    const pyqInsight = preparePYQInsight(pyqData?.patterns || [], pyqData?.totalExams || 5);

    await saveDashboardInsights(userId, {
        learningVelocity,
        retentionScore,
        mostStudiedSubject,
        weakestSubject,
        lastUpdated: 0,
    });

    return (
        <main className="container-premium section-spacing animate-in fade-in duration-500">
            {/* AI Learning Profile - shows detected strengths/weaknesses with edit option */}
            <DashboardProfileWrapper userId={userId} />

            {/* Classroom - Students join teacher-led classes */}
            <ClassroomWidget userId={userId} />

            {/* SRS Due Card and Stats - wrapped in client component */}
            <DashboardSRSWrapper
                cardsDueToday={cardsDueToday}
                nextReviewTime={nextReviewTime}
                srsTopics={srsTopics}
                totalSRSCards={totalSRSCards}
                reviewedToday={reviewedToday}
            />

            {/* PYQ Insights - Shows high-ROI topics from past exams */}
            <section className="mb-8">
                <PYQInsights insight={pyqInsight} />
            </section>

            {/* ── All charts + stat cards (client) ── */}
            <DashboardCharts
                weeklyData={velocityData.weeklyData}
                retentionScore={retentionScore}
                heatmapData={heatmapData}
                topicsMastered={topicsMastered}
                topicsDelta={topicsDelta}
                velocityPct={velocityPct}
                velocityTrend={velocityTrend}
            />
        </main>
    );
}