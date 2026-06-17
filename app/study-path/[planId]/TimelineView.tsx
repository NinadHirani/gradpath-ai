"use client";

import React from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from "recharts";

interface TimelineViewProps {
  topics: any[];
  tasks: any[];
}

export default function TimelineView({ topics, tasks }: TimelineViewProps) {
  // Process data for Recharts
  if (!topics.length || !tasks.length) return <div className="p-12 text-center text-[var(--text-tertiary)]">No timeline data available.</div>;
  
  const sortedTopics = [...topics].sort((a, b) => a.order_index - b.order_index);
  
  const data = sortedTopics.map(topic => {
    const topicTasks = tasks.filter(t => t.topic_id === topic.id);
    if (topicTasks.length === 0) return null;
    
    const dates = topicTasks.map(t => new Date(t.scheduled_date).getTime());
    const startDate = Math.min(...dates);
    const endDate = Math.max(...dates);
    
    return {
      name: topic.name,
      start: startDate,
      end: endDate,
      duration: Math.max(1, (endDate - startDate) / (1000 * 60 * 60 * 24) + 1),
      status: topic.status
    };
  }).filter(Boolean) as any[];

  if (data.length === 0) return <div className="p-12 text-center text-[var(--text-tertiary)]">Insufficient task data for timeline.</div>;

  const minDate = Math.min(...data.map(d => d.start));

  const chartData = data.map(d => ({
    name: d.name,
    startOffset: Math.round((d.start - minDate) / (1000 * 60 * 60 * 24)),
    duration: d.duration,
    status: d.status
  }));

  return (
    <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 shadow-sm">
      <h3 className="mb-8 text-lg font-bold text-[var(--text-primary)]">Study Timeline</h3>
      
      <div className="h-[400px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            barCategoryGap={10}
          >
            <XAxis type="number" hide domain={[0, 'dataMax + 5']} />
            <YAxis 
              dataKey="name" 
              type="category" 
              width={150} 
              tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip 
              cursor={{ fill: 'transparent' }}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  return (
                    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3 text-xs shadow-xl ring-1 ring-black/5">
                      <p className="font-bold text-[var(--text-primary)] mb-1">{data.name}</p>
                      <p className="text-[var(--text-secondary)] font-medium">Days {data.startOffset + 1} — {data.startOffset + Math.round(data.duration)}</p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Bar dataKey="startOffset" stackId="a" fill="transparent" />
            <Bar dataKey="duration" stackId="a" radius={[0, 6, 6, 0]}>
              {chartData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.status === 'completed' ? 'var(--accent-green)' : 'var(--accent-blue)'}
                  fillOpacity={entry.status === 'completed' ? 0.7 : 0.5}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      
      <div className="mt-4 flex justify-center gap-6">
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-sm bg-[var(--accent-blue)] opacity-50"></div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">Planned</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 rounded-sm bg-[var(--accent-green)] opacity-70"></div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">Completed</span>
        </div>
      </div>
    </div>
  );
}
