"use client";
// @ts-nocheck
/* eslint-disable */
const INLINE_STYLE = <T,>(o: T): T => o;
/* eslint-disable react/no-inline-styles */

import { useState, useEffect } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, ResponsiveContainer,
} from "recharts";

// ── Theme-friendly config ───────────────────────────────────────────────────
const SUBJECT_EMOJI: Record<string, string> = { 
  Mathematics: "📐", 
  Physics: "⚡️", 
  Chemistry: "🧪", 
  Biology: "🧬" 
};

interface IntensityConfig { bg: string; border: string; text: string; label: string; }
const INTENSITY: Record<number, IntensityConfig> = {
  0: { bg: "var(--bg-tertiary)", border: "var(--border-subtle)", text: "var(--text-tertiary)", label: "" },
  1: { bg: "rgba(245,158,11,0.06)", border: "rgba(245,158,11,0.25)", text: "var(--accent-amber)", label: "Low" },
  2: { bg: "rgba(245,158,11,0.12)", border: "var(--accent-amber)", text: "var(--accent-amber)", label: "Mid" },
  3: { bg: "rgba(220,38,38,0.12)", border: "var(--accent-red)", text: "var(--accent-red)", label: "High" },
};

// ── Stat card icon components (inline SVGs — no lucide dep needed) ──────────
interface SVGIconProps { color: string; }
const IconBookOpen: React.FC<SVGIconProps> = ({ color }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
  </svg>
);
const IconBrain: React.FC<SVGIconProps> = ({ color }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 5a3 3 0 1 0-5.993.142 4 4 0 0 0-2.867 3.518 4 4 0 0 0 1.018 3.055A4 4 0 1 0 12 18.93"/>
    <path d="M12 5a3 3 0 1 1 5.993.142 4 4 0 0 1 2.867 3.518 4 4 0 0 1-1.018 3.055A4 4 0 1 1 12 18.93"/>
  </svg>
);
const IconActivity: React.FC<SVGIconProps> = ({ color }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
  </svg>
);

// ── Sub-components ───────────────────────────────────────────────────────────
interface ChartTooltipProps { active?: boolean; payload?: any[]; label?: string; }
function ChartTooltip({ active, payload, label }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ 
      background: "var(--bg-secondary)", 
      border: "1px solid var(--border-subtle)", 
      borderRadius: 10, 
      padding: "10px 14px", 
      boxShadow: "var(--shadow-md)" 
    }}>
      <p style={{ margin: 0, fontSize: 12, color: "var(--text-tertiary)", fontWeight: 600 }}>{label}</p>
      <p style={{ margin: "4px 0 0", fontSize: 18, fontWeight: 700, color: "var(--text-primary)" }}>
        {payload[0].value} <span style={{ fontSize: 12, color: "var(--text-tertiary)", fontWeight: 400 }}>topics</span>
      </p>
    </div>
  );
}

interface ArcGaugeProps { score: number; color: string; }
function ArcGauge({ score, color }: ArcGaugeProps) {
  const pct      = Math.min(Math.max(score / 100, 0.001), 0.999);
  const angle    = Math.PI * pct;
  const cx = 100, cy = 90, r = 72;
  const endX     = cx - r * Math.cos(angle);
  const endY     = cy - r * Math.sin(angle);
  const largeArc = pct > 0.5 ? 1 : 0;
  return (
    <svg viewBox="0 0 200 96" width="100%" style={{ display: "block", maxWidth: 240, margin: "0 auto" }}>
      <path d={`M ${cx-r} ${cy} A ${r} ${r} 0 0 1 ${cx+r} ${cy}`} fill="none" stroke="var(--bg-tertiary)" strokeWidth="14" strokeLinecap="round"/>
      <path d={`M ${cx-r} ${cy} A ${r} ${r} 0 ${largeArc} 1 ${endX.toFixed(2)} ${endY.toFixed(2)}`} fill="none" stroke={color} strokeWidth="14" strokeLinecap="round"/>
      <circle cx={endX} cy={endY} r="5" fill={color}/>
      <text x={cx-r-4} y={cy+14} fontSize="9" fill="var(--text-tertiary)" textAnchor="middle">0</text>
      <text x={cx+r+4} y={cy+14} fontSize="9" fill="var(--text-tertiary)" textAnchor="middle">100</text>
    </svg>
  );
}

// ── Card style helper ────────────────────────────────────────────────────────
const card = (visible: boolean, delay: number, extra: React.CSSProperties = {}): React.CSSProperties => ({
  opacity:    visible ? 1 : 0,
  transform:  visible ? "translateY(0)" : "translateY(14px)",
  transition: `opacity 0.45s ease ${delay}s, transform 0.45s ease ${delay}s`,
  background: "var(--bg-secondary)",
  borderRadius: 16,
  border:     "1px solid var(--border-subtle)",
  padding:    "22px 20px",
  boxShadow:  "var(--shadow-sm)",
  ...extra,
});

interface WeeklyDatum {
  week: string;
  topicsLearned: number;
}

interface HeatmapDatum {
  subject: string;
  unit: string;
  weaknessIntensity: number;
  topics: string[];
}

interface DashboardChartsProps {
  weeklyData?: WeeklyDatum[];
  retentionScore?: number;
  heatmapData?: HeatmapDatum[];
  topicsMastered?: number;
  topicsDelta?: number;
  velocityPct?: number;
  velocityTrend?: string;
  isLoading?: boolean;
  errorMessage?: string;
}

// ── Main Component ───────────────────────────────────────────────────────────
export default function DashboardCharts({
  weeklyData,
  retentionScore,
  heatmapData,
  topicsMastered,
  topicsDelta,
  velocityPct,
  velocityTrend,
  isLoading = false,
  errorMessage,
}: DashboardChartsProps) {
  const [tooltip,   setTooltip]   = useState<string | null>(null);
  const [animScore, setAnimScore] = useState<number>(0);
  const [visible,   setVisible]   = useState<boolean>(false);

  const resolvedWeeklyData = Array.isArray(weeklyData) ? weeklyData : [];
  const resolvedRetentionScore = typeof retentionScore === "number" ? retentionScore : 0;
  const resolvedHeatmapData = Array.isArray(heatmapData) ? heatmapData : [];
  const resolvedTopicsMastered = typeof topicsMastered === "number" ? topicsMastered : 0;
  const resolvedTopicsDelta = typeof topicsDelta === "number" ? topicsDelta : 0;
  const resolvedVelocityPct = typeof velocityPct === "number" ? velocityPct : 0;
  const resolvedVelocityTrend = typeof velocityTrend === "string" ? velocityTrend : "Stable";

  useEffect(() => {
    setTimeout(() => setVisible(true), 80);
    let start: number | null = null;
    const animate = (ts: number) => {
      if (!start) start = ts;
      const p = Math.min((ts - (start as number)) / 1200, 1);
      setAnimScore(Math.round((1 - Math.pow(1 - p, 3)) * resolvedRetentionScore));
      if (p < 1) requestAnimationFrame(animate);
    };
    setTimeout(() => requestAnimationFrame(animate), 300);
  }, [resolvedRetentionScore]);

  const gaugeColor = resolvedRetentionScore >= 80 ? "var(--accent-green)" : resolvedRetentionScore >= 50 ? "var(--accent-amber)" : "var(--accent-red)";
  const gaugeBg    = resolvedRetentionScore >= 80 ? "rgba(22,163,74,0.12)" : resolvedRetentionScore >= 50 ? "rgba(245,158,11,0.12)" : "rgba(220,38,38,0.12)";
  const gaugeLabel = resolvedRetentionScore >= 80 ? "Excellent" : resolvedRetentionScore >= 50 ? "Good" : "Needs Work";

  const subjects = [...new Set(resolvedHeatmapData.map(d => d.subject))].sort();
  const units    = [...new Set(resolvedHeatmapData.map(d => d.unit))].sort();

  const statCards = [
    {
      Icon: IconBookOpen, iconColor: "var(--accent-blue)", iconBg: "rgba(16,163,249,0.12)",
      eyebrow: "All time",       eyebrowColor: "var(--text-tertiary)",
      label: "Topics Mastered",  value: String(resolvedTopicsMastered), valueColor: "var(--text-primary)",
      badge: `++${resolvedTopicsDelta}`, badgeColor: "var(--accent-green)", badgeBg: "rgba(22,163,74,0.12)", badgeBorder: "rgba(22,163,74,0.35)",
    },
    {
      Icon: IconBrain, iconColor: "var(--accent-green)", iconBg: "rgba(22,163,74,0.12)",
      eyebrow: "Current",              eyebrowColor: "var(--text-tertiary)",
      label: "Knowledge Retention",    value: `${resolvedRetentionScore}%`, valueColor: gaugeColor,
      badge: "Health",  badgeColor: "var(--accent-blue)", badgeBg: "rgba(16,163,249,0.12)", badgeBorder: "rgba(16,163,249,0.35)",
    },
    {
      Icon: IconActivity, iconColor: "var(--accent-blue)", iconBg: "rgba(16,163,249,0.12)",
      eyebrow: resolvedVelocityTrend,  eyebrowColor: "var(--accent-blue)",
      label: "Learning Velocity",     value: `+${resolvedVelocityPct}%`, valueColor: "var(--accent-blue)",
      badge: "vs Last Week", badgeColor: "var(--accent-purple)", badgeBg: "rgba(168,85,247,0.12)", badgeBorder: "rgba(168,85,247,0.3)",
    },
  ];

  return (
    <div className="space-y-6 mt-6">
      {isLoading && (
        <div style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-subtle)", borderRadius: 12, padding: "12px 16px", color: "var(--text-secondary)" }}>
          Loading dashboard analytics...
        </div>
      )}
      {errorMessage && (
        <div style={{ background: "rgba(220,38,38,0.12)", border: "1px solid rgba(220,38,38,0.35)", borderRadius: 12, padding: "12px 16px", color: "var(--accent-red)" }}>
          {errorMessage}
        </div>
      )}
      
      <style>{`
        @keyframes popIn { 
          from { opacity:0; transform:translateX(-50%) translateY(6px); } 
          to { opacity:1; transform:translateX(-50%) translateY(0); } 
        }
      `}</style>

      {/* Header */}
      <div style={{ opacity: visible?1:0, transform: visible?"none":"translateY(-8px)", transition: "all 0.4s ease", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 42, height: 42, borderRadius: 12, background: "var(--accent-blue)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(16,163,249,.2)", flexShrink: 0 }}>
            <IconActivity color="var(--bg-secondary)" />
          </div>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 800, color: "var(--text-primary)", letterSpacing: "-0.02em" }}>Study Analytics</h1>
            <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}>Track your learning velocity, memory retention, and knowledge gaps.</p>
          </div>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {statCards.map((s, i) => (
          <div key={i} style={card(visible, 0.05 + i * 0.07, { display: "flex", flexDirection: "column", gap: 16 })}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: s.iconBg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <s.Icon color={s.iconColor} />
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, color: s.eyebrowColor, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                {s.eyebrow}
              </span>
            </div>
            <div>
              <p style={{ fontSize: 11, fontWeight: 600, color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 8 }}>
                {s.label}
              </p>
              <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 8 }}>
                <span style={{ fontSize: 36, fontWeight: 800, color: s.valueColor, letterSpacing: "-0.03em", lineHeight: 1 }}>
                  {s.value}
                </span>
                <span style={{ fontSize: 11, fontWeight: 700, color: s.badgeColor, background: s.badgeBg, border: `1px solid ${s.badgeBorder}`, padding: "3px 10px", borderRadius: 20, marginBottom: 4, whiteSpace: "nowrap" }}>
                  {s.badge}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Charts Row ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">

        {/* Learning Velocity */}
        <div style={card(visible, 0.2)}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 }}>
            <div>
              <h2 style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary)" }}>Learning Velocity</h2>
              <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 3 }}>Topics mastered per week</p>
            </div>
            <span style={{ fontSize: 11, fontWeight: 600, color: "var(--accent-blue)", background: "rgba(16,163,249,0.12)", padding: "3px 10px", borderRadius: 20, border: "1px solid rgba(16,163,249,0.3)", flexShrink: 0 }}>
              Weekly Trend
            </span>
          </div>
          <div style={{ height: 215 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={resolvedWeeklyData} margin={{ top: 4, right: 8, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="velGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="var(--accent-blue)"/>
                    <stop offset="100%" stopColor="var(--accent-purple)"/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="var(--border-subtle)"/>
                <XAxis dataKey="week" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "var(--text-tertiary)" }} dy={8}/>
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "var(--text-tertiary)" }}/>
                <RechartsTooltip content={<ChartTooltip />} cursor={{ stroke: "var(--border-subtle)", strokeWidth: 2 }}/>
                <Line type="monotone" dataKey="topicsLearned" stroke="url(#velGrad)" strokeWidth={2.5}
                  dot={{ r: 4, fill: "var(--bg-secondary)", stroke: "var(--accent-blue)", strokeWidth: 2.5 }}
                  activeDot={{ r: 5.5, fill: "var(--accent-blue)", stroke: "rgba(16,163,249,0.12)", strokeWidth: 3 }}/>
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Retention Score */}
        <div style={card(visible, 0.25, { display: "flex", flexDirection: "column" })}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 }}>
            <div>
              <h2 style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary)" }}>Retention Score</h2>
              <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 3 }}>Average memory health</p>
            </div>
            <span style={{ fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", background: "var(--bg-tertiary)", padding: "3px 10px", borderRadius: 20, border: "1px solid var(--border-subtle)", flexShrink: 0 }}>
              SM-2 Algorithm
            </span>
          </div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 20 }}>
            <ArcGauge score={animScore} color={gaugeColor} />
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 44, fontWeight: 800, color: gaugeColor, letterSpacing: "-0.04em", lineHeight: 1 }}>
                {animScore}<span style={{ fontSize: 22, fontWeight: 700 }}>%</span>
              </div>
              <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 6, fontWeight: 500 }}>Average Memory Health</p>
              <span style={{ display: "inline-block", marginTop: 8, fontSize: 12, fontWeight: 700, color: gaugeColor, background: gaugeBg, padding: "4px 16px", borderRadius: 20 }}>
                {gaugeLabel}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Weakness Heatmap ── */}
      <div style={card(visible, 0.35)}>
        <div style={{ display: "flex", alignItems: "flex-start", marginBottom: 20, flexWrap: "wrap", gap: 12, justifyContent: "space-between" }}>
          <div>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary)" }}>Weakness Heatmap</h2>
            <p style={{ fontSize: 12, color: "var(--text-tertiary)", marginTop: 3 }}>Identified knowledge gaps based on chat interactions and quizzes.</p>
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            {[["var(--bg-tertiary)", "var(--border-subtle)", "var(--text-tertiary)", "Good"], ["rgba(245,158,11,0.06)", "rgba(245,158,11,0.25)", "var(--accent-amber)", "Review"], ["rgba(220,38,38,0.12)", "var(--accent-red)", "var(--accent-red)", "Critical"]].map(([bg, bdr, txt, lbl]) => (
              <div key={lbl} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <div style={{ width: 12, height: 12, borderRadius: 3, background: bg, border: `1.5px solid ${bdr}` }}/>
                <span style={{ fontSize: 11, fontWeight: 600, color: txt }}>{lbl}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <div style={{ minWidth: 520 }}>
            {/* Column headers */}
            <div style={{ display: "grid", gridTemplateColumns: `160px repeat(${units.length},1fr)`, gap: 8, marginBottom: 8 }}>
              <div/>
              {units.map(u => (
                <div key={u} style={{ textAlign: "center", fontSize: 11, fontWeight: 700, color: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.07em" }}>{u}</div>
              ))}
            </div>

            {/* Subject rows */}
            {subjects.map((subject, si) => (
              <div key={subject} style={{
                display: "grid", gridTemplateColumns: `160px repeat(${units.length},1fr)`, gap: 8, marginBottom: 8,
                opacity: visible?1:0, transform: visible?"none":"translateY(8px)",
                transition: `opacity 0.4s ease ${0.4 + si*0.07}s, transform 0.4s ease ${0.4 + si*0.07}s`,
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: "var(--bg-tertiary)", border: "1px solid var(--border-subtle)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, flexShrink: 0 }}>
                    {(SUBJECT_EMOJI as Record<string, string>)[subject] ?? "📖"}
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)" }}>{subject}</span>
                </div>

                {units.map(unit => {
                  const dp        = resolvedHeatmapData.find(d => d.subject === subject && d.unit === unit);
                  const intensity = dp?.weaknessIntensity ?? 0;
                  const topics    = dp?.topics ?? [];
                  const cfg       = INTENSITY[intensity as number];
                  const cellId    = `${subject}-${unit}`;
                  const hovered   = tooltip === cellId;
                  return (
                    <div key={cellId} style={{ position: "relative", aspectRatio: "1" }}
                      onMouseEnter={() => intensity > 0 && setTooltip(cellId)}
                      onMouseLeave={() => setTooltip(null)}>
                      <button disabled={intensity === 0} style={{
                        width: "100%", height: "100%", borderRadius: 10,
                        background: cfg.bg,
                        border: `1.5px solid ${cfg.border}`,
                        cursor: intensity > 0 ? "pointer" : "default",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        flexDirection: "column", gap: 2,
                        transition: "all 0.18s ease",
                        transform: hovered ? "scale(1.09)" : "scale(1)",
                        boxShadow: hovered ? `0 4px 14px var(--border-subtle)` : "none",
                        opacity: hovered ? 0.9 : 1,
                      }}>
                        {intensity > 0 && (
                          <>
                            <span style={{ fontSize: 14, fontWeight: 800, color: cfg.text, lineHeight: 1 }}>{intensity}</span>
                            <span style={{ fontSize: 9, fontWeight: 700, color: cfg.text, opacity: 0.7, letterSpacing: "0.05em", textTransform: "uppercase" }}>{cfg.label}</span>
                          </>
                        )}
                      </button>

                      {hovered && topics.length > 0 && (
                        <div style={{
                          position: "absolute", bottom: "calc(100% + 10px)", left: "50%",
                          transform: "translateX(-50%)",
                          background: "var(--bg-secondary)", borderRadius: 12, padding: "13px 15px",
                          width: 205, zIndex: 99, pointerEvents: "none",
                          boxShadow: "var(--shadow-lg)",
                          border: "1px solid var(--border-subtle)",
                          animation: "popIn 0.15s ease",
                        }}>
                          <p style={{ fontSize: 11, fontWeight: 700, color: "var(--text-primary)", paddingBottom: 8, marginBottom: 8, borderBottom: "1px solid var(--border-subtle)" }}>
                            Needs Improvement
                          </p>
                          {topics.map((t, i) => (
                            <div key={i} style={{ display: "flex", gap: 7, marginBottom: i < topics.length-1 ? 6 : 0, alignItems: "flex-start" }}>
                              <span style={{ color: "var(--accent-purple)", fontSize: 10, marginTop: 2.5, flexShrink: 0 }}>◆</span>
                              <span style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.45 }}>{t}</span>
                            </div>
                          ))}
                          <p style={{ fontSize: 10, color: "var(--text-tertiary)", marginTop: 10, paddingTop: 8, borderTop: "1px solid var(--border-subtle)", textAlign: "center", fontStyle: "italic" }}>
                            Click to review with AI Copilot
                          </p>
                          <div style={{ position: "absolute", bottom: -5, left: "50%", transform: "translateX(-50%) rotate(45deg)", width: 9, height: 9, background: "var(--bg-secondary)", borderRight: "1px solid var(--border-subtle)", borderBottom: "1px solid var(--border-subtle)" }}/>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
}