"use client";

import React, { useState } from "react";
import { List, Calendar as CalendarIcon, BarChart } from "lucide-react";
import TopicListView from "./TopicListView";
import CalendarView from "./CalendarView";
import TimelineView from "./TimelineView";

export default function ViewTabs({ plan }: { plan: any }) {
  const [activeTab, setActiveTab] = useState("topics");

  return (
    <div className="space-y-6">
      <div className="flex gap-1 rounded-[12px] bg-[var(--bg-tertiary)] p-1">
        <button
          onClick={() => setActiveTab("topics")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-[8px] py-2.5 text-sm font-bold transition-all ${
            activeTab === "topics"
              ? "bg-[var(--bg-secondary)] text-[var(--text-primary)] shadow-sm"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <List size={18} />
          Topic Path
        </button>
        <button
          onClick={() => setActiveTab("calendar")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-[8px] py-2.5 text-sm font-bold transition-all ${
            activeTab === "calendar"
              ? "bg-[var(--bg-secondary)] text-[var(--text-primary)] shadow-sm"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <CalendarIcon size={18} />
          Calendar
        </button>
        <button
          onClick={() => setActiveTab("timeline")}
          className={`flex flex-1 items-center justify-center gap-2 rounded-[8px] py-2.5 text-sm font-bold transition-all ${
            activeTab === "timeline"
              ? "bg-[var(--bg-secondary)] text-[var(--text-primary)] shadow-sm"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          <BarChart size={18} />
          Timeline
        </button>
      </div>

      <div className="min-h-[400px]">
        {activeTab === "topics" && <TopicListView topics={plan.topics} tasks={plan.tasks} />}
        {activeTab === "calendar" && <CalendarView tasks={plan.tasks} />}
        {activeTab === "timeline" && <TimelineView topics={plan.topics} tasks={plan.tasks} />}
      </div>
    </div>
  );
}
