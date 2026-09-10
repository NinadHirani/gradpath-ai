"use client";

import { useState, useEffect } from "react";

// ── Icons ────────────────────────────────────────────────────────────────────
const IconBriefcase  = ({ color = "#10a3f9", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><line x1="12" y1="12" x2="12" y2="12.01"/>
  </svg>
);
const IconTarget     = ({ color = "#10a3f9", size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
  </svg>
);
const IconArrowRight = ({ color = "#171717", size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
  </svg>
);
const IconCheck      = ({ color = "#22c55e", size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/><polyline points="9 12 11 14 15 10"/>
  </svg>
);
const IconCircle     = ({ color = "#f59e0b", size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
  </svg>
);
const IconZap        = ({ color = "#10a3f9", size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
  </svg>
);

// ── Sample data ──────────────────────────────────────────────────────────────
const ROLES = [
  "Frontend Engineer",
  "Data Scientist",
  "Product Manager",
  "Backend Engineer",
  "ML Engineer",
  "DevOps Engineer",
] as const;

const READINESS_DATA = {
  "Frontend Engineer": {
    percentage: 72,
    matchedSkills: ["HTML & CSS", "JavaScript Fundamentals", "React Basics", "Git & Version Control"],
    missingSkills:  ["TypeScript", "Performance Optimization", "Testing (Jest/Cypress)", "Web Accessibility"],
  },
  "Data Scientist": {
    percentage: 55,
    matchedSkills: ["Python Programming", "Statistics & Probability", "Data Visualization"],
    missingSkills:  ["Machine Learning (sklearn)", "SQL & Databases", "Feature Engineering", "Model Deployment", "Pandas / NumPy advanced"],
  },
  "Product Manager": {
    percentage: 40,
    matchedSkills: ["Communication Skills", "Basic Market Research"],
    missingSkills:  ["Roadmap Planning", "OKR / KPI Frameworks", "User Story Writing", "A/B Testing", "Stakeholder Management"],
  },
  "Backend Engineer": {
    percentage: 85,
    matchedSkills: ["Node.js / Express", "REST API Design", "SQL Databases", "Authentication & JWT", "Docker Basics", "Git"],
    missingSkills:  ["Message Queues (Kafka)", "gRPC"],
  },
  "ML Engineer": {
    percentage: 48,
    matchedSkills: ["Python", "Linear Algebra", "NumPy / Pandas"],
    missingSkills:  ["PyTorch / TensorFlow", "MLOps & CI/CD", "Model Serving", "Distributed Training", "Cloud Platforms"],
  },
  "DevOps Engineer": {
    percentage: 33,
    matchedSkills: ["Linux Basics", "Git"],
    missingSkills:  ["Kubernetes", "CI/CD Pipelines", "Infrastructure as Code", "Monitoring & Alerting", "Cloud (AWS/GCP)", "Networking"],
  },
};

type CareerRole = keyof typeof READINESS_DATA;

// ── Helpers ───────────────────────────────────────────────────────────────────
const card = (extra = {}) => ({
  background: "var(--color-surface-card)", borderRadius: "var(--rounded-xl)",
  border: "1px solid var(--color-hairline)", boxShadow: "var(--shadow-sm)",
  ...extra,
});

type GaugeColor = {
  stroke: string;
  text: string;
  bg: string;
  border: string;
  glow: string;
};

function getColor(pct: number): GaugeColor {
  if (pct >= 80) return { stroke: "#22c55e", text: "#22c55e", bg: "rgba(34,197,94,0.12)", border: "rgba(34,197,94,0.35)", glow: "rgba(34,197,94,0.15)" };
  if (pct >= 40) return { stroke: "#10a3f9", text: "#10a3f9", bg: "rgba(16,163,249,0.12)", border: "rgba(16,163,249,0.3)", glow: "rgba(99,102,241,0.15)" };
  return       { stroke: "#f59e0b", text: "#f59e0b", bg: "rgba(245,158,11,0.12)", border: "rgba(245,158,11,0.35)", glow: "rgba(249,115,22,0.15)" };
}

function getLabel(pct: number) {
  if (pct >= 80) return "Job-Ready";
  if (pct >= 60) return "Almost There";
  if (pct >= 40) return "Progressing";
  return "Getting Started";
}

// ── Animated circular progress ────────────────────────────────────────────────
function CircularProgress({ target, color }: { target: number; color: GaugeColor }) {
  const [pct, setPct] = useState(0);
  const r = 45, circ = 2 * Math.PI * r;

  useEffect(() => {
    let start: number | null = null;
    const run = (ts: number) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / 900, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setPct(Math.round(ease * target));
      if (p < 1) requestAnimationFrame(run);
    };
    const t = setTimeout(() => requestAnimationFrame(run), 200);
    return () => clearTimeout(t);
  }, [target]);

  const dash = (pct / 100) * circ;

  return (
    <div style={{ position: "relative", width: 180, height: 180, flexShrink: 0 }}>
      {/* Glow */}
      <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: color.glow, filter: "blur(16px)", transform: "scale(0.85)" }} />
      <svg width="180" height="180" viewBox="0 0 100 100" style={{ transform: "rotate(-90deg)" }}>
        {/* Track */}
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-surface-strong)" strokeWidth="9"/>
        {/* Progress */}
        <circle cx="50" cy="50" r={r} fill="none"
          stroke={color.stroke} strokeWidth="9"
          strokeDasharray={`${dash.toFixed(1)} ${circ}`}
          strokeLinecap="round"
          style={{ transition: "stroke-dasharray 0.05s linear" }}
        />
      </svg>
      {/* Text */}
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: 36, fontWeight: 900, color: color.text, letterSpacing: "-0.04em", lineHeight: 1 }}>{pct}%</span>
        <span style={{ fontSize: 10, fontWeight: 700, color: "var(--color-muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 4 }}>Ready</span>
      </div>
    </div>
  );
}

// ── Main ─────────────────────────────────────────────────────────────────────
export default function CareerPage() {
  const [selectedRole, setSelectedRole] = useState<CareerRole>(ROLES[0]);
  const [visible,      setVisible]      = useState(false);

  useEffect(() => { setTimeout(() => setVisible(true), 80); }, []);

  const readiness = READINESS_DATA[selectedRole];
  const color     = getColor(readiness.percentage);

  useEffect(() => {
    const requiredSkills = [...readiness.matchedSkills, ...readiness.missingSkills];
    const alignedSubjects = requiredSkills.slice(0, 4);

    void fetch("/api/career/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetRole: selectedRole,
        requiredSkills,
        gapSkills: readiness.missingSkills,
        alignedSubjects,
      }),
    }).catch(() => {
      // Non-blocking persistence for chat context.
    });
  }, [selectedRole, readiness]);

  const fadeIn = (delay = 0) => ({
    opacity:    visible ? 1 : 0,
    transform:  visible ? "translateY(0)" : "translateY(12px)",
    transition: `opacity 0.45s ease ${delay}s, transform 0.45s ease ${delay}s`,
  });

  return (
    <main className="main-content" style={{ minHeight: "100vh" }}>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        button:focus { outline: none; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-thumb { background: var(--color-hairline-strong); border-radius: 4px; }
        .scrollbar-none::-webkit-scrollbar { display: none; }
      `}</style>

      {/* ── Outer wrapper ── */}
      <div className="p-3 sm:p-6 md:p-7 max-w-[1040px] mx-auto w-full">

        {/* ── Page header ── */}
        <div style={{ ...fadeIn(0), display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: "var(--rounded-lg)", background: "var(--color-primary)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "var(--shadow-md)", flexShrink: 0 }}>
              <IconBriefcase color="var(--color-on-primary)" size={20} />
            </div>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 600, color: "var(--color-ink)", letterSpacing: "-0.02em", fontFamily: "var(--font-display)" }}>Career Simulator</h1>
              <p style={{ fontSize: 13, color: "var(--color-body)", marginTop: 2 }}>
                See how your coursework aligns with industry roles and generate actionable bridging roadmaps.
              </p>
            </div>
          </div>
        </div>

        {/* ── Body: sidebar + main ── */}
        <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-4 md:gap-5 items-start">

          {/* ── Sidebar / Role Selector (horizontal scroll on mobile) ── */}
          <div style={fadeIn(0.1)} className="flex flex-row md:flex-col gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-none w-full">
            <span className="hidden md:block" style={{ fontSize: 10, fontWeight: 800, color: "var(--color-muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4, paddingLeft: 4 }}>
              Target Roles
            </span>
            {ROLES.map((role, i) => {
              const isActive = role === selectedRole;
              const rd = READINESS_DATA[role];
              const c  = getColor(rd.percentage);
              return (
                <button key={role} onClick={() => setSelectedRole(role)} className="flex-shrink-0 min-w-[140px] md:min-w-0 md:w-full" style={{
                  textAlign: "left", padding: "10px 12px", borderRadius: 10,
                  border: `1.5px solid ${isActive ? "rgba(16,163,249,0.3)" : "var(--color-hairline)"}`,
                  background: isActive ? "rgba(16,163,249,0.12)" : "var(--color-surface-card)",
                  cursor: "pointer",
                  opacity: visible ? 1 : 0,
                  transform: visible ? "none" : "translateY(-8px)",
                  transition: `opacity 0.4s ease ${0.1 + i * 0.05}s, transform 0.4s ease ${0.1 + i * 0.05}s, background 0.15s, border-color 0.15s`,
                }}>
                  <span style={{ fontSize: 13, fontWeight: isActive ? 700 : 500, color: isActive ? "var(--accent-blue)" : "var(--color-body)", display: "block", marginBottom: 5 }}>
                    {role}
                  </span>
                  {/* Mini progress bar */}
                  <div style={{ height: 4, background: "var(--color-surface-strong)", borderRadius: 99, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${rd.percentage}%`, background: c.stroke, borderRadius: 99 }} />
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 700, color: c.text, marginTop: 4, display: "block" }}>
                    {rd.percentage}% ready
                  </span>
                </button>
              );
            })}
          </div>

          {/* ── Main content ── */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            {/* Readiness card */}
            <div style={{ ...fadeIn(0.2), ...card({ overflow: "hidden", position: "relative" }) }} className="p-4 sm:p-6 md:p-7">
              {/* Ambient glow */}
              <div style={{ position: "absolute", top: -60, right: -60, width: 200, height: 200, borderRadius: "50%", background: color.glow, filter: "blur(40px)", pointerEvents: "none" }} />

              <div style={{ position: "relative" }}>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: "var(--color-ink)", letterSpacing: "-0.02em" }}>{selectedRole}</h2>
                <p style={{ fontSize: 12, color: "var(--color-muted)", marginTop: 3, marginBottom: 24 }}>Your Academic Readiness Score</p>

                {/* Score + skills row */}
                <div className="flex flex-col sm:flex-row gap-5 sm:gap-6 items-center sm:items-start flex-wrap">
                  {/* Circle */}
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                    <CircularProgress key={selectedRole} target={readiness.percentage} color={color} />
                    <span style={{ fontSize: 12, fontWeight: 700, color: color.text, background: color.bg, border: `1px solid ${color.border}`, padding: "3px 14px", borderRadius: 20 }}>
                      {getLabel(readiness.percentage)}
                    </span>
                  </div>

                  {/* Skills */}
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0 w-full">
                    {/* Mastered */}
                    <div style={{ background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.35)", borderRadius: 12, padding: "16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
                        <IconCheck size={16} color="#22c55e" />
                        <span style={{ fontSize: 12, fontWeight: 800, color: "#22c55e", textTransform: "uppercase", letterSpacing: "0.07em" }}>Mastered</span>
                      </div>
                      {readiness.matchedSkills.length > 0 ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                          {readiness.matchedSkills.map(s => (
                            <div key={s} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                              <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#22c55e", flexShrink: 0 }} />
                              <span style={{ fontSize: 12, color: "var(--color-body)", fontWeight: 500 }}>{s}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p style={{ fontSize: 12, color: "#86EFAC", fontStyle: "italic" }}>None yet</p>
                      )}
                    </div>

                    {/* Missing */}
                    <div style={{ background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.35)", borderRadius: 12, padding: "16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
                        <IconCircle size={16} color="#f59e0b" />
                        <span style={{ fontSize: 12, fontWeight: 800, color: "#f59e0b", textTransform: "uppercase", letterSpacing: "0.07em" }}>Missing</span>
                      </div>
                      {readiness.missingSkills.length > 0 ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                          {readiness.missingSkills.map(s => (
                            <div key={s} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                              <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#f59e0b", flexShrink: 0 }} />
                              <span style={{ fontSize: 12, color: "#f59e0b", fontWeight: 500 }}>{s}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <IconZap color="#22c55e" size={14} />
                          <span style={{ fontSize: 12, color: "#22c55e", fontWeight: 700 }}>None! Ready to apply.</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bridging roadmap card */}
            {readiness.missingSkills.length > 0 && (
              <div style={{
                ...fadeIn(0.3),
                ...card({ padding: "20px 22px" }),
                borderLeft: "4px solid #10a3f9",
                background: "var(--color-surface-card)",
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                      <IconTarget color="#10a3f9" size={18} />
                      <h3 style={{ fontSize: 15, fontWeight: 800, color: "var(--color-ink)" }}>Bridging Roadmap</h3>
                    </div>
                    <p style={{ fontSize: 12, color: "var(--color-body)", maxWidth: 440, lineHeight: 1.65 }}>
                      Bridge the gap between your current knowledge and the requirements for{" "}
                      <strong style={{ color: "var(--color-ink)" }}>{selectedRole}</strong>.{" "}
                      AI will generate a personalised study plan covering all {readiness.missingSkills.length} missing skills.
                    </p>
                  </div>
                  <button style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "12px 20px", borderRadius: 12, fontSize: 13, fontWeight: 700,
                    background: "var(--color-primary)",
                    color: "var(--color-on-primary)", border: "none", cursor: "pointer",
                    boxShadow: "var(--shadow-md)",
                    whiteSpace: "nowrap", flexShrink: 0,
                  }}>
                    Generate Plan <IconArrowRight />
                  </button>
                </div>

                {/* Skill pills */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 16 }}>
                  {readiness.missingSkills.map(s => (
                    <span key={s} style={{ fontSize: 11, fontWeight: 600, color: "#10a3f9", background: "rgba(16,163,249,0.12)", border: "1px solid rgba(16,163,249,0.3)", padding: "4px 11px", borderRadius: 20 }}>
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* All-ready state */}
            {readiness.missingSkills.length === 0 && (
              <div style={{
                ...fadeIn(0.3),
                ...card({ padding: "20px 22px" }),
                borderLeft: "4px solid #22c55e",
                background: "rgba(34,197,94,0.12)",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <IconZap color="#22c55e" size={18} />
                  <div>
                    <h3 style={{ fontSize: 14, fontWeight: 800, color: "#22c55e" }}>You&apos;re job-ready!</h3>
                    <p style={{ fontSize: 12, color: "#22c55e", marginTop: 2 }}>Your current skillset fully covers the requirements for <strong>{selectedRole}</strong>. Start applying!</p>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </main>
  );
}
