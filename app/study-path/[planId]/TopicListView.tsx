"use client";

import React from "react";
import { CheckCircle2, Lock, Play, BookOpen, Brain, HelpCircle } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

interface TopicListViewProps {
  topics: any[];
  tasks: any[];
}

export default function TopicListView({ topics, tasks }: TopicListViewProps) {
  const { planId } = useParams();
  
  // Sort topics by order index
  const sortedTopics = [...topics].sort((a, b) => a.order_index - b.order_index);

  return (
    <div className="space-y-4">
      {sortedTopics.map((topic, index) => {
        // Topic is unlocked if it's the first incomplete topic or if it's already completed
        const topicTasks = tasks.filter(t => t.topic_id === topic.id);
        const isCompleted = topic.status === 'completed';
        const previousIncomplete = sortedTopics.slice(0, index).some(t => t.status !== 'completed');
        const isUnlocked = !previousIncomplete || isCompleted;

        return (
          <div
            key={topic.id}
            className={`group relative overflow-hidden rounded-[16px] border transition-all ${
              isUnlocked
                ? "border-[var(--border-subtle)] bg-[var(--bg-secondary)] shadow-sm hover:shadow-md"
                : "border-transparent bg-[var(--bg-tertiary)] opacity-60"
            }`}
          >
            {!isUnlocked && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-[rgba(0,0,0,0.05)] backdrop-blur-[1px]">
                <div className="flex flex-col items-center gap-2 text-[var(--text-tertiary)]">
                  <Lock size={24} />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Locked</span>
                </div>
              </div>
            )}

            <div className="p-6">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-tertiary)]">
                      Topic {index + 1}
                    </span>
                    {isCompleted && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[rgba(34,197,94,0.1)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-green)]">
                        <CheckCircle2 size={10} />
                        Completed
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-[var(--text-primary)]">{topic.name}</h3>
                  <p className="text-xs text-[var(--text-secondary)]">{topic.unit || "General Unit"}</p>
                </div>

                {isUnlocked && !isCompleted && (
                  <Link
                    href={`/study-path/${planId}/today`}
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-blue)] text-white shadow-lg transition-transform hover:scale-110 active:scale-95"
                  >
                    <Play size={20} fill="currentColor" />
                  </Link>
                )}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                {[
                  { icon: BookOpen, label: "Learn", type: "learn" },
                  { icon: Brain, label: "Practice", type: "practice" },
                  { icon: HelpCircle, label: "Quiz", type: "quiz" },
                ].map((task) => {
                  const taskData = topicTasks.find(t => t.task_type === task.type);
                  const done = taskData?.status === 'completed';

                  return (
                    <div
                      key={task.type}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                        done
                          ? "border-[rgba(34,197,94,0.3)] bg-[rgba(34,197,94,0.05)] text-[var(--accent-green)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
                      }`}
                    >
                      <task.icon size={14} />
                      {task.label}
                      {done && <CheckCircle2 size={12} />}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
