'use client';

import { useState, useEffect, useMemo } from 'react';
import { cn } from '@/lib/design-system';
import type { StudyRoadmap } from '@/lib/copilot-types';

type ChatMessageLite = {
  role: 'user' | 'assistant';
  content: string;
  toolResult?: {
    tool?: string;
    data?: any;
  };
};

interface MentorPopupProps {
  isOpen: boolean;
  onClose: () => void;
  messages: ChatMessageLite[];
}

interface MentorContextData {
  performance: {
    retentionScore: number;
    topicsMastered: number;
    weeklyVelocity: number;
    velocityTrend: string;
    weakestTopics: string[];
  };
  tasks: string[];
  coachNote: string;
}

// ── Icons ────────────────────────────────────────────────────────────────────
const IconX = ({ size = 16 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
  >
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const IconBot = ({ size = 18, color = 'var(--accent-blue)' }: { size?: number; color?: string }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3" y="11" width="18" height="10" rx="2" />
    <circle cx="12" cy="5" r="2" />
    <line x1="12" y1="7" x2="12" y2="11" />
    <line x1="8" y1="15" x2="8.01" y2="15" />
    <line x1="16" y1="15" x2="16.01" y2="15" />
  </svg>
);

const IconCheck = ({ size = 12, color = 'white' }: { size?: number; color?: string }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="3"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const IconMap = ({ size = 14, color = 'var(--accent-blue)' }: { size?: number; color?: string }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
    <line x1="9" y1="3" x2="9" y2="18" />
    <line x1="15" y1="6" x2="15" y2="21" />
  </svg>
);

const IconSpark = ({ size = 14, color = 'var(--accent-amber)' }: { size?: number; color?: string }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </svg>
);

const IconTrend = ({ size = 14, color = 'var(--accent-green)' }: { size?: number; color?: string }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
    <polyline points="17 6 23 6 23 12" />
  </svg>
);

interface StatCardProps {
  label: string;
  value: string | number;
  variant?: 'blue' | 'green' | 'amber' | 'red';
}

function StatCard({ label, value, variant = 'blue' }: StatCardProps) {
  const variantClasses = {
    blue: 'bg-accent-blue-dim border-accent-blue/30',
    green: 'bg-accent-green-dim border-accent-green/30',
    amber: 'bg-amber/10 border-accent-amber/30',
    red: 'bg-accent-red/10 border-accent-red/30',
  };

  const textColorClasses = {
    blue: 'text-accent-blue',
    green: 'text-accent-green',
    amber: 'text-accent-amber',
    red: 'text-accent-red',
  };

  return (
    <div className={cn('rounded-md border p-3', variantClasses[variant])}>
      <p className="text-xs font-bold text-text-tertiary uppercase tracking-wide mb-1">{label}</p>
      <p className={cn('text-lg font-bold tracking-tight leading-none', textColorClasses[variant])}>
        {value}
      </p>
    </div>
  );
}

interface SectionProps {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}

function Section({ icon, title, children }: SectionProps) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-1.5 mb-3">
        {icon}
        <span className="text-xs font-bold text-text-primary uppercase tracking-widest">{title}</span>
      </div>
      {children}
    </div>
  );
}

function extractCurrentTopic(messages: ChatMessageLite[]): string {
  const latest = [...messages].reverse().find((m) => m.role === 'user' && m.content?.trim());
  if (!latest) return '';
  const first = latest.content.replace(/\s+/g, ' ').trim().split(/[\n.!?]/)[0];
  return (first || latest.content).replace(/^eli5\s*:?\s*/i, '').slice(0, 80);
}

function extractRoadmapFromMessages(messages: ChatMessageLite[]): StudyRoadmap | null {
  const roadmapMessage = [...messages].reverse().find((m) => {
    return (
      m.role === 'assistant' &&
      m.toolResult?.tool === 'generate_roadmap' &&
      m.toolResult?.data?.roadmap
    );
  });

  return (roadmapMessage?.toolResult?.data?.roadmap as StudyRoadmap) || null;
}

export default function MentorPopup({ isOpen, onClose, messages }: MentorPopupProps) {
  const [contextData, setContextData] = useState<MentorContextData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [taskState, setTaskState] = useState<Record<number, boolean>>({});
  const [visible, setVisible] = useState(false);
  const [dynamicRoadmap, setDynamicRoadmap] = useState<StudyRoadmap | null>(null);

  const currentTopic = useMemo(() => extractCurrentTopic(messages), [messages]);
  const roadmapFromMessages = useMemo(() => extractRoadmapFromMessages(messages), [messages]);
  const roadmap = roadmapFromMessages || dynamicRoadmap;

  const roadmapTopics = useMemo(() => {
    if (!roadmap) return [] as string[];
    return roadmap.units
      .slice(0, 2)
      .flatMap((unit) => unit.topics.slice(0, 2).map((topic) => `${unit.title}: ${topic.name}`))
      .slice(0, 4);
  }, [roadmap]);

  useEffect(() => {
    if (!isOpen) {
      setVisible(false);
      return;
    }

    const v = setTimeout(() => setVisible(true), 30);
    setLoading(true);
    setError(null);

    let cancelled = false;

    async function loadMentorData() {
      try {
        const res = await fetch(
          `/api/mentor/context?userId=anonymous&topic=${encodeURIComponent(currentTopic)}`
        );
        const json = await res.json();

        if (!cancelled) {
          if (res.ok && json?.success) {
            setContextData({
              performance: json.performance,
              tasks: Array.isArray(json.tasks) ? json.tasks : [],
              coachNote: json.coachNote || '',
            });
          } else {
            setError('Unable to load mentor context right now.');
          }
        }

        if (!roadmapFromMessages && currentTopic) {
          const roadmapRes = await fetch('/api/copilot/search', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: currentTopic }),
          });

          const roadmapJson = await roadmapRes.json();
          if (!cancelled && roadmapRes.ok && roadmapJson?.success && roadmapJson?.roadmap) {
            setDynamicRoadmap(roadmapJson.roadmap as StudyRoadmap);
          }
        }
      } catch {
        if (!cancelled) {
          setError('Mentor data is temporarily unavailable.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadMentorData();

    return () => {
      cancelled = true;
      clearTimeout(v);
    };
  }, [isOpen, currentTopic, roadmapFromMessages]);

  if (!isOpen) return null;

  const retention = contextData?.performance.retentionScore ?? 0;
  const gaugeVariant: 'green' | 'amber' | 'red' =
    retention >= 80 ? 'green' : retention >= 50 ? 'amber' : 'red';

  return (
    <>
      {/* Overlay */}
      <div
        onClick={onClose}
        className={cn(
          'fixed inset-0 bg-black/25 backdrop-blur-sm z-40 transition-opacity duration-300',
          visible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        )}
      />

      {/* Aside Panel */}
      <aside
        className={cn(
          'fixed top-0 right-0 bottom-0 w-96 max-w-[calc(100vw_-_12px)] z-50',
          'bg-bg-secondary border-l border-border-subtle shadow-lg',
          'flex flex-col transition-transform duration-300',
          visible ? 'translate-x-0' : 'translate-x-full'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-bg-primary shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-accent-blue-dim flex items-center justify-center shrink-0">
              <IconBot />
            </div>
            <div>
              <p className="text-sm font-bold text-text-primary">Mentor Assistant</p>
              <p className="text-xs text-text-tertiary mt-px">Live guidance from your learning data</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close mentor popup"
            title="Close mentor popup"
            className="w-8 h-8 rounded-md border border-border-subtle bg-bg-tertiary flex items-center justify-center text-text-secondary hover:text-text-primary hover:border-border-default transition-colors"
          >
            <IconX />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading && (
            <div className="flex flex-col items-center justify-center gap-3 pt-16">
              <div className="w-9 h-9 rounded-full border-3 border-accent-blue-dim border-t-accent-blue animate-spin" />
              <p className="text-sm text-text-tertiary font-medium">Building your mentor plan...</p>
            </div>
          )}

          {!loading && error && (
            <div className="rounded-md border border-accent-red/30 bg-accent-red/10 p-3 text-sm text-accent-red">
              {error}
            </div>
          )}

          {!loading && contextData && (
            <>
              <Section icon={<IconTrend />} title="Performance Snapshot">
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <StatCard
                    label="Retention"
                    value={`${contextData.performance.retentionScore}%`}
                    variant={gaugeVariant}
                  />
                  <StatCard
                    label="Topics Mastered"
                    value={contextData.performance.topicsMastered}
                    variant="blue"
                  />
                  <StatCard
                    label="Weekly Velocity"
                    value={`${contextData.performance.weeklyVelocity} topics`}
                    variant="amber"
                  />
                  <StatCard
                    label="Trend"
                    value={contextData.performance.velocityTrend}
                    variant="green"
                  />
                </div>
                <div className="rounded-md border border-accent-purple/30 bg-accent-purple-dim p-3">
                  <div className="flex items-start gap-2">
                    <div className="mt-px shrink-0">
                      <IconSpark />
                    </div>
                    <p className="text-xs text-accent-purple leading-relaxed">
                      {contextData.coachNote}
                    </p>
                  </div>
                </div>
              </Section>

              <div className="h-px bg-bg-primary my-5" />

              <Section icon={<IconBot size={14} color="var(--accent-blue)" />} title="Current Topic">
                <div className="rounded-md border border-border-subtle bg-bg-tertiary p-3 text-sm font-medium text-text-secondary">
                  {currentTopic || "No active topic yet - start chatting!"}
                </div>
              </Section>

              <div className="h-px bg-bg-primary my-5" />

              <Section icon={<IconCheck size={14} color="var(--accent-blue)" />} title="Suggested Tasks">
                {contextData.tasks.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {contextData.tasks.map((task, i) => {
                      const done = Boolean(taskState[i]);
                      return (
                        <div
                          key={task}
                          onClick={() => setTaskState((s) => ({ ...s, [i]: !s[i] }))}
                          className={cn(
                            'flex items-center gap-3 p-3 rounded-md border cursor-pointer transition-all',
                            done
                              ? 'bg-accent-green-dim border-accent-green/30'
                              : 'bg-bg-tertiary border-border-subtle'
                          )}
                        >
                          <div
                            className={cn(
                              'w-5 h-5 rounded-sm flex-shrink-0 border-2 flex items-center justify-center transition-all',
                              done
                                ? 'bg-accent-green border-accent-green'
                                : 'bg-bg-secondary border-text-tertiary'
                            )}
                          >
                            {done && <IconCheck size={10} color="white" />}
                          </div>
                          <span
                            className={cn(
                              'text-xs font-medium leading-relaxed flex-1 transition-all',
                              done
                                ? 'text-accent-green line-through'
                                : 'text-text-secondary'
                            )}
                          >
                            {task}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-text-tertiary italic">No tasks generated yet.</p>
                )}
              </Section>

              <div className="h-px bg-bg-primary my-5" />

              <Section icon={<IconMap />} title="Roadmap Focus">
                {roadmapTopics.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {roadmapTopics.map((topic, i) => (
                      <div
                        key={topic}
                        className="flex items-center gap-3 p-2.5 rounded-md bg-bg-tertiary border border-border-subtle"
                      >
                        <div className="w-5 h-5 rounded-sm bg-accent-blue-dim flex items-center justify-center flex-shrink-0 text-xs font-bold text-accent-blue">
                          {i + 1}
                        </div>
                        <span className="text-xs font-medium text-text-secondary leading-relaxed">
                          {topic}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-md border border-dashed border-border-subtle bg-bg-tertiary p-3 text-center">
                    <p className="text-xs text-text-tertiary leading-relaxed">
                      Ask for a roadmap in chat - e.g.{' '}
                      <em className="text-accent-blue">&quot;build roadmap for DBMS&quot;</em> - to get
                      guided milestones here.
                    </p>
                  </div>
                )}
              </Section>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
