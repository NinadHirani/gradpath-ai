import { getLearningVelocity, calculateRetentionScore, generateWeaknessHeatmap } from '@/lib/analytics-engine';
import DashboardCharts from './DashboardCharts';
import { saveDashboardInsights } from '@/lib/dashboard-store';

export default async function DashboardPage() {
    const userId = 'anonymous';

    const [velocityData, retentionScore, heatmapData] = await Promise.all([
        getLearningVelocity(userId),
        calculateRetentionScore(userId),
        generateWeaknessHeatmap(userId),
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

    await saveDashboardInsights(userId, {
        learningVelocity,
        retentionScore,
        mostStudiedSubject,
        weakestSubject,
        lastUpdated: 0,
    });

    return (
        <main className="max-w-5xl mx-auto px-6 py-8 animate-in fade-in duration-500">

           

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