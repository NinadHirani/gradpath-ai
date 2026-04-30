import { getPYQPatterns } from "@/lib/pyq-patterns";
import { PYQPatternViz, TopicRecommendations } from "@/components/PYQWidgets";

export default async function PYQAnalysis() {
  const analysis = await getPYQPatterns("temp-dev-user", "GTU-CS-DSA");
  
  // Adapt lib response to the format expected by widgets
  const topicFrequency = analysis.patterns.map(p => ({
    name: p.unitName,
    frequency: p.frequency
  }));

  return (
    <main className="max-w-5xl mx-auto px-6 py-8 animate-in fade-in duration-500">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Past 5 Years Exam Analysis</h1>
        <p className="text-[var(--text-secondary)] mt-2">Analysis for {analysis.subject}</p>
      </div>

      <PYQPatternViz
        data={topicFrequency}
        title="Topic Appearance Frequency"
      />

      <TopicRecommendations analysis={{ topicFrequency }} />
    </main>
  );
}
