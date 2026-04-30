"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

export function PYQPatternViz({ data, title }: { data: any[], title: string }) {
  return (
    <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 mb-6">
      <h3 className="mb-4 text-lg font-semibold text-[var(--text-primary)]">{title}</h3>
      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <XAxis dataKey="name" tick={{ fontSize: 12, fill: "var(--text-secondary)" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: "var(--text-secondary)" }} axisLine={false} tickLine={false} />
            <Tooltip 
              contentStyle={{ background: "var(--bg-secondary)", border: "1px solid var(--border-subtle)", borderRadius: "8px" }}
              itemStyle={{ color: "var(--text-primary)", fontWeight: 500 }}
            />
            <Bar dataKey="frequency" fill="var(--accent-purple)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function TopicRecommendations({ analysis }: { analysis: any }) {
  const sorted = [...(analysis?.topicFrequency || [])]
    .sort((a, b) => b.frequency - a.frequency)
    .slice(0, 5);

  return (
    <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6">
      <h3 className="mb-4 text-lg font-semibold text-[var(--text-primary)]">🎯 Study This First</h3>
      <div className="grid gap-4">
        {sorted.map((topic, i) => (
          <div key={i} className="flex items-center gap-4 rounded-[8px] bg-[var(--bg-tertiary)] p-4 border border-[var(--border-subtle)]">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[rgba(168,85,247,0.15)] text-[var(--accent-purple)] font-bold">
              #{i + 1}
            </span>
            <div>
              <h4 className="font-medium text-[var(--text-primary)]">{topic.name}</h4>
              <p className="text-sm text-[var(--text-secondary)]">{topic.frequency}% of past papers · High priority</p>
            </div>
          </div>
        ))}
        {sorted.length === 0 && (
          <div className="text-[var(--text-secondary)] text-sm">No topics available yet.</div>
        )}
      </div>
    </div>
  );
}
