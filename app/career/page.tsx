"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { toast } from "sonner";

// ── Icons ────────────────────────────────────────────────────────────────────
const IconBriefcase = ({ color = "#10a3f9", size = 20 }: { color?: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><line x1="12" y1="12" x2="12" y2="12.01"/>
  </svg>
);
const IconTarget = ({ color = "#10a3f9", size = 18 }: { color?: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
  </svg>
);
const IconArrowRight = ({ color = "currentColor", size = 16 }: { color?: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
  </svg>
);
const IconCheck = ({ color = "#22c55e", size = 15 }: { color?: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/><polyline points="9 12 11 14 15 10"/>
  </svg>
);
const IconCircle = ({ color = "#f59e0b", size = 15 }: { color?: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
  </svg>
);
const IconZap = ({ color = "#10a3f9", size = 14 }: { color?: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
  </svg>
);
const IconPlus = ({ color = "currentColor", size = 14 }: { color?: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
  </svg>
);
const IconSparkles = ({ color = "#eab308", size = 16 }: { color?: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>
  </svg>
);
const IconBook = ({ color = "currentColor", size = 16 }: { color?: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M6 6h10"/><path d="M6 10h10"/>
  </svg>
);
const IconExternal = ({ color = "currentColor", size = 14 }: { color?: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
  </svg>
);

// ── Types ────────────────────────────────────────────────────────────────────
interface SkillDetail {
  name: string;
  category: 'core' | 'tools' | 'concepts' | 'domain';
  importance: 'critical' | 'recommended' | 'optional';
  description?: string;
  matchedEvidence?: string;
  estimatedHoursToLearn?: number;
}

interface CourseworkAlignment {
  courseName: string;
  skillsCovered: string[];
  relevancePercentage: number;
}

interface ElectiveRecommendation {
  courseName: string;
  skillsCovered: string[];
  potentialScoreBoost: number;
  description: string;
}

interface SimulationData {
  targetRole: string;
  roleSummary: string;
  percentage: number;
  simulatedPercentage?: number;
  readinessLabel: string;
  simulatedReadinessLabel?: string;
  matchedSkills: SkillDetail[];
  missingSkills: SkillDetail[];
  simulatedAcquiredSkills: string[];
  courseworkAlignment: CourseworkAlignment[];
  highImpactElectives: ElectiveRecommendation[];
  estimatedTimeToJobMonths: number;
  simulatedTimeToJobMonths?: number;
  knownSkills: string[];
}

interface Milestone {
  phase: string;
  title: string;
  durationWeeks: number;
  focusSkills: string[];
  topics: string[];
  deliverables: string[];
}

interface PortfolioProject {
  title: string;
  tagline: string;
  skillsDemonstrated: string[];
  description: string;
  keyFeatures: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}

interface BridgingPlan {
  targetRole: string;
  overview: string;
  estimatedTotalWeeks: number;
  weeklyCommitmentHours: number;
  milestones: Milestone[];
  portfolioProjects: PortfolioProject[];
  highYieldResources: Array<{ title: string; type: 'doc' | 'course' | 'practice'; link?: string }>;
  studyPlanId?: string | null;
}

// ── Curated Preset Roles ─────────────────────────────────────────────────────
const PRESET_ROLES = [
  "Frontend Engineer",
  "Backend Engineer",
  "Full Stack Engineer",
  "Data Scientist",
  "ML Engineer",
  "DevOps Engineer",
  "Cybersecurity Analyst",
  "Cloud Architect",
  "Product Manager",
];

// ── Helpers ──────────────────────────────────────────────────────────────────
const card = (extra = {}) => ({
  background: "var(--color-surface-card)",
  borderRadius: "var(--rounded-xl)",
  border: "1px solid var(--color-hairline)",
  boxShadow: "var(--shadow-sm)",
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
  if (pct >= 60) return { stroke: "#10a3f9", text: "#10a3f9", bg: "rgba(16,163,249,0.12)", border: "rgba(16,163,249,0.3)", glow: "rgba(16,163,249,0.15)" };
  if (pct >= 40) return { stroke: "#eab308", text: "#eab308", bg: "rgba(234,179,8,0.12)", border: "rgba(234,179,8,0.3)", glow: "rgba(234,179,8,0.15)" };
  return { stroke: "#f97316", text: "#f97316", bg: "rgba(249,115,22,0.12)", border: "rgba(249,115,22,0.35)", glow: "rgba(249,115,22,0.15)" };
}

// ── Animated circular progress gauge ──────────────────────────────────────────
function CircularProgress({
  target,
  simulatedTarget,
  color,
}: {
  target: number;
  simulatedTarget?: number;
  color: GaugeColor;
}) {
  const [pct, setPct] = useState(0);
  const r = 45, circ = 2 * Math.PI * r;

  const displayTarget = simulatedTarget !== undefined ? simulatedTarget : target;

  useEffect(() => {
    let start: number | null = null;
    const run = (ts: number) => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / 750, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setPct(Math.round(ease * displayTarget));
      if (p < 1) requestAnimationFrame(run);
    };
    const t = setTimeout(() => requestAnimationFrame(run), 100);
    return () => clearTimeout(t);
  }, [displayTarget]);

  const dash = (pct / 100) * circ;
  const isSimulated = simulatedTarget !== undefined && simulatedTarget !== target;

  return (
    <div style={{ position: "relative", width: 175, height: 175, flexShrink: 0 }}>
      {/* Ambient Glow */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          background: isSimulated ? "rgba(34,197,94,0.18)" : color.glow,
          filter: "blur(18px)",
          transform: "scale(0.85)",
          transition: "background 0.3s ease",
        }}
      />
      <svg width="175" height="175" viewBox="0 0 100 100" style={{ transform: "rotate(-90deg)" }}>
        {/* Track */}
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-surface-strong)" strokeWidth="8.5"/>
        {/* Progress */}
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={isSimulated ? "#22c55e" : color.stroke}
          strokeWidth="8.5"
          strokeDasharray={`${dash.toFixed(1)} ${circ}`}
          strokeLinecap="round"
          style={{ transition: "stroke-dasharray 0.05s linear, stroke 0.3s ease" }}
        />
      </svg>
      {/* Gauge Label */}
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: 36, fontWeight: 900, color: isSimulated ? "#22c55e" : color.text, letterSpacing: "-0.04em", lineHeight: 1 }}>
          {pct}%
        </span>
        <span style={{ fontSize: 10, fontWeight: 700, color: "var(--color-muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 4 }}>
          {isSimulated ? "Simulated" : "Readiness"}
        </span>
      </div>
    </div>
  );
}

// ── Main Career Page ─────────────────────────────────────────────────────────
export default function CareerPage() {
  const [selectedRole, setSelectedRole] = useState<string>(PRESET_ROLES[0]);
  const [customRoleInput, setCustomRoleInput] = useState("");
  const [isCustomRole, setIsCustomRole] = useState(false);

  // Profile and simulation data
  const [simulation, setSimulation] = useState<SimulationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [simulatingRole, setSimulatingRole] = useState(false);

  // Interactive What-If Simulation State
  const [simulatedSkills, setSimulatedSkills] = useState<string[]>([]);
  
  // Custom Known Coursework / Skills
  const [userKnownSkills, setUserKnownSkills] = useState<string[]>([]);
  const [newSkillInput, setNewSkillInput] = useState("");
  const [isAddingSkill, setIsAddingSkill] = useState(false);

  // Bridging Roadmap Generation State
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [generatedPlan, setGeneratedPlan] = useState<BridgingPlan | null>(null);
  const [isExportingPlan, setIsExportingPlan] = useState(false);
  const [exportedPlanId, setExportedPlanId] = useState<string | null>(null);

  // Visual Entrance
  const [visible, setVisible] = useState(false);
  useEffect(() => { setTimeout(() => setVisible(true), 80); }, []);

  // 1. Initial Load: Fetch saved profile & initial simulation
  useEffect(() => {
    let isMounted = true;

    async function loadInitialData() {
      try {
        setLoading(true);
        // Load saved profile if available
        const profileRes = await fetch("/api/career/profile");
        let initialRole = PRESET_ROLES[0];
        let initialKnown: string[] = [];

        if (profileRes.ok) {
          const profileData = await profileRes.json();
          if (profileData?.profile?.targetRole) {
            initialRole = profileData.profile.targetRole;
            setSelectedRole(initialRole);
            if (!PRESET_ROLES.includes(initialRole)) {
              setIsCustomRole(true);
            }
          }
          if (Array.isArray(profileData?.profile?.knownSkills) && profileData.profile.knownSkills.length > 0) {
            initialKnown = profileData.profile.knownSkills;
            setUserKnownSkills(initialKnown);
          }
          if (Array.isArray(profileData?.profile?.simulatedSkills)) {
            setSimulatedSkills(profileData.profile.simulatedSkills);
          }
        }

        // Run initial simulation
        await runSimulation(initialRole, initialKnown, []);
      } catch (err) {
        console.error("Failed to load initial career profile:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    void loadInitialData();
    return () => { isMounted = false; };
  }, []);

  // Run dynamic simulation via API
  async function runSimulation(
    targetRole: string,
    knownSkills: string[] = userKnownSkills,
    simSkills: string[] = simulatedSkills
  ) {
    setSimulatingRole(true);
    try {
      const res = await fetch("/api/career/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole,
          knownSkills,
          simulatedSkills: simSkills,
        }),
      });

      if (!res.ok) {
        throw new Error(`Simulation failed: ${res.statusText}`);
      }

      const resData = await res.json();
      if (resData.success && resData.data) {
        setSimulation(resData.data);
        if (resData.data.knownSkills && resData.data.knownSkills.length > userKnownSkills.length) {
          setUserKnownSkills(resData.data.knownSkills);
        }
      }
    } catch (err) {
      console.error("[CareerPage] Simulation error:", err);
      toast.error("Failed to update simulation. Using local assessment.");
    } finally {
      setSimulatingRole(false);
    }
  }

  // Handle selecting a preset role
  function handleSelectPresetRole(role: string) {
    setSelectedRole(role);
    setIsCustomRole(false);
    setSimulatedSkills([]);
    setGeneratedPlan(null);
    setExportedPlanId(null);
    void runSimulation(role, userKnownSkills, []);
  }

  // Handle submitting a custom role
  function handleCustomRoleSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const trimmed = customRoleInput.trim();
    if (!trimmed) {
      toast.error("Please enter a role title");
      return;
    }

    setSelectedRole(trimmed);
    setIsCustomRole(true);
    setSimulatedSkills([]);
    setGeneratedPlan(null);
    setExportedPlanId(null);
    setCustomRoleInput("");
    toast.success(`Simulating career path for "${trimmed}"...`);
    void runSimulation(trimmed, userKnownSkills, []);
  }

  // Toggle What-If simulation for a missing skill
  function toggleSimulateSkill(skillName: string) {
    const isSimulated = simulatedSkills.includes(skillName);
    const updated = isSimulated
      ? simulatedSkills.filter(s => s !== skillName)
      : [...simulatedSkills, skillName];

    setSimulatedSkills(updated);
    void runSimulation(selectedRole, userKnownSkills, updated);

    if (!isSimulated) {
      toast.success(`Simulating acquisition of ${skillName}`);
    }
  }

  // Reset What-If simulation
  function handleResetSimulation() {
    setSimulatedSkills([]);
    void runSimulation(selectedRole, userKnownSkills, []);
    toast.info("Simulation reset to baseline");
  }

  // Add custom coursework/skill pill
  function handleAddSkill() {
    const trimmed = newSkillInput.trim();
    if (!trimmed) return;
    if (userKnownSkills.some(s => s.toLowerCase() === trimmed.toLowerCase())) {
      toast.info("Skill or subject already listed");
      setNewSkillInput("");
      setIsAddingSkill(false);
      return;
    }

    const updated = [...userKnownSkills, trimmed];
    setUserKnownSkills(updated);
    setNewSkillInput("");
    setIsAddingSkill(false);
    toast.success(`Added "${trimmed}" to your profile`);
    void runSimulation(selectedRole, updated, simulatedSkills);
  }

  // Remove a coursework/skill pill
  function handleRemoveSkill(skillToRemove: string) {
    const updated = userKnownSkills.filter(s => s !== skillToRemove);
    setUserKnownSkills(updated);
    void runSimulation(selectedRole, updated, simulatedSkills);
  }

  // Generate Bridging Roadmap
  async function handleGeneratePlan() {
    if (!simulation) return;
    setIsGeneratingPlan(true);

    try {
      const res = await fetch("/api/career/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole: selectedRole,
          missingSkills: simulation.missingSkills.map(s => s.name),
          matchedSkills: simulation.matchedSkills.map(s => s.name),
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to generate bridging plan");
      }

      const data = await res.json();
      if (data.success && data.plan) {
        setGeneratedPlan(data.plan);
        toast.success("Bridging Roadmap generated successfully!");
      }
    } catch (err) {
      console.error("[CareerPage] Error generating plan:", err);
      toast.error("Could not generate plan. Please try again.");
    } finally {
      setIsGeneratingPlan(false);
    }
  }

  // Export Plan to Study Path
  async function handleExportToStudyPath() {
    if (!simulation || !generatedPlan) return;
    setIsExportingPlan(true);

    try {
      const res = await fetch("/api/career/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole: selectedRole,
          missingSkills: simulation.missingSkills.map(s => s.name),
          matchedSkills: simulation.matchedSkills.map(s => s.name),
          exportToStudyPath: true,
        }),
      });

      if (!res.ok) throw new Error("Failed to export to Study Path");

      const data = await res.json();
      if (data.success && data.plan?.studyPlanId) {
        setExportedPlanId(data.plan.studyPlanId);
        toast.success("Bridging plan exported to Study Path!");
      }
    } catch (err) {
      console.error("[CareerPage] Error exporting to study path:", err);
      toast.error("Failed to export plan.");
    } finally {
      setIsExportingPlan(false);
    }
  }

  const fadeIn = (delay = 0) => ({
    opacity: visible ? 1 : 0,
    transform: visible ? "translateY(0)" : "translateY(10px)",
    transition: `opacity 0.4s ease ${delay}s, transform 0.4s ease ${delay}s`,
  });

  const basePercentage = simulation?.percentage || 0;
  const simulatedPercentage = simulation?.simulatedPercentage ?? basePercentage;
  const isSimulatingActive = simulatedSkills.length > 0;
  const scoreDelta = simulatedPercentage - basePercentage;
  const activeColor = getColor(isSimulatingActive ? simulatedPercentage : basePercentage);

  return (
    <main className="main-content" style={{ minHeight: "100vh" }}>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        button:focus { outline: none; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-thumb { background: var(--color-hairline-strong); border-radius: 4px; }
        .scrollbar-none::-webkit-scrollbar { display: none; }
        @keyframes pulseGlow {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
      `}</style>

      {/* ── Outer wrapper ── */}
      <div className="page-container-grid w-full">

        {/* ── Page Header ── */}
        <div style={{ ...fadeIn(0), display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, flexWrap: "wrap", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{
              width: 44, height: 44, borderRadius: "var(--rounded-lg)",
              background: "var(--color-primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 4px 12px rgba(130,81,238,0.25)", flexShrink: 0
            }}>
              <IconBriefcase color="#ffffff" size={22} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <h1 style={{ fontSize: 22, fontWeight: 700, color: "var(--color-ink)", letterSpacing: "-0.02em", fontFamily: "var(--font-display)" }}>
                  Career Simulator
                </h1>
                <span style={{
                  fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em",
                  padding: "3px 8px", borderRadius: "var(--rounded-sm, 6px)", background: "rgba(130,81,238,0.1)", color: "var(--color-primary)", border: "1px solid rgba(130,81,238,0.25)"
                }}>
                  Academic Engine
                </span>
              </div>
              <p style={{ fontSize: 13, color: "var(--color-body)", marginTop: 3 }}>
                Simulate how your university coursework aligns with industry tech roles, run interactive what-if scenarios, and generate actionable bridging roadmaps.
              </p>
            </div>
          </div>
        </div>

        {/* ── Student Academic Context & Coursework Bar ── */}
        <div style={{ ...fadeIn(0.05), ...card({ padding: "14px 18px", marginBottom: 18 }) }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <IconBook color="#10a3f9" size={16} />
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--color-ink)", letterSpacing: "-0.01em" }}>
                Your Academic Coursework & Skills:
              </span>
              <span style={{ fontSize: 11, color: "var(--color-muted)" }}>
                ({userKnownSkills.length} detected from profile & documents)
              </span>
            </div>

            {/* Add skill toggle */}
            {!isAddingSkill ? (
              <button
                onClick={() => setIsAddingSkill(true)}
                style={{
                  display: "flex", alignItems: "center", gap: 5,
                  fontSize: 11, fontWeight: 600, color: "var(--color-primary)",
                  background: "rgba(16,163,249,0.08)", border: "1px dashed rgba(16,163,249,0.35)",
                  padding: "4px 10px", borderRadius: 8, cursor: "pointer"
                }}
              >
                <IconPlus size={12} /> Add Course or Skill
              </button>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <input
                  type="text"
                  placeholder="e.g. Docker, Operating Systems..."
                  value={newSkillInput}
                  onChange={(e) => setNewSkillInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") handleAddSkill(); }}
                  autoFocus
                  style={{
                    fontSize: 11, padding: "5px 10px", borderRadius: 6,
                    border: "1px solid var(--color-hairline-strong)", background: "var(--color-surface)",
                    color: "var(--color-ink)", outline: "none"
                  }}
                />
                <button
                  onClick={handleAddSkill}
                  style={{
                    fontSize: 11, fontWeight: 700, padding: "5px 10px", borderRadius: 6,
                    background: "var(--color-primary)", color: "var(--color-on-primary)", border: "none", cursor: "pointer"
                  }}
                >
                  Add
                </button>
                <button
                  onClick={() => setIsAddingSkill(false)}
                  style={{ fontSize: 11, color: "var(--color-muted)", background: "none", border: "none", cursor: "pointer", padding: "0 4px" }}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {/* Skill Pills */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
            {userKnownSkills.map(skill => (
              <span
                key={skill}
                style={{
                  fontSize: 11, fontWeight: 500, color: "var(--color-body)",
                  background: "var(--color-surface-strong)", border: "1px solid var(--color-hairline)",
                  padding: "3px 9px", borderRadius: 14, display: "inline-flex", alignItems: "center", gap: 6
                }}
              >
                {skill}
                <button
                  onClick={() => handleRemoveSkill(skill)}
                  title="Remove skill"
                  style={{ background: "none", border: "none", color: "var(--color-muted)", cursor: "pointer", fontSize: 12, lineHeight: 1 }}
                >
                  &times;
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* ── Custom Role Search Bar ── */}
        <div style={{ ...fadeIn(0.08), ...card({ padding: "12px 16px", marginBottom: 18, background: "rgba(16,163,249,0.04)" }) }}>
          <form onSubmit={handleCustomRoleSubmit} style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <div style={{ position: "relative", flex: 1 }}>
              <input
                type="text"
                placeholder="Search or simulate any role (e.g. AI Systems Architect, Mobile iOS Engineer, Quant Dev...)"
                value={customRoleInput}
                onChange={(e) => setCustomRoleInput(e.target.value)}
                style={{
                  width: "100%", padding: "10px 14px", borderRadius: 10,
                  border: "1px solid var(--color-hairline)", background: "var(--color-surface-card)",
                  color: "var(--color-ink)", fontSize: 13, outline: "none"
                }}
              />
            </div>
            <button
              type="submit"
              disabled={simulatingRole}
              style={{
                display: "flex", alignItems: "center", gap: 6,
                padding: "10px 18px", borderRadius: 10, fontSize: 13, fontWeight: 700,
                background: "var(--color-primary)", color: "var(--color-on-primary)",
                border: "none", cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0,
                opacity: simulatingRole ? 0.7 : 1
              }}
            >
              <IconSparkles size={15} color="#ffffff" />
              {simulatingRole ? "Simulating..." : "Simulate Role"}
            </button>
          </form>
        </div>

        {/* ── Main Layout: Role Selector Sidebar + Simulation Canvas ── */}
        <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-4 md:gap-5 items-start">

          {/* ── Left Sidebar / Target Roles ── */}
          <div style={fadeIn(0.1)} className="flex flex-row md:flex-col gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-none w-full">
            <span className="hidden md:block" style={{ fontSize: 10, fontWeight: 800, color: "var(--color-muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 4, paddingLeft: 4 }}>
              Target Tech Roles
            </span>

            {/* Custom active role if any */}
            {isCustomRole && (
              <div
                className="flex-shrink-0 min-w-[145px] md:min-w-0 md:w-full"
                style={{
                  textAlign: "left", padding: "10px 12px", borderRadius: 10,
                  border: "1.5px solid rgba(16,163,249,0.5)",
                  background: "rgba(16,163,249,0.14)",
                  marginBottom: 4
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#10a3f9" }}>
                    {selectedRole}
                  </span>
                  <span style={{ fontSize: 9, fontWeight: 800, background: "#10a3f9", color: "#fff", padding: "1px 5px", borderRadius: 4 }}>
                    CUSTOM
                  </span>
                </div>
                <span style={{ fontSize: 10, fontWeight: 700, color: activeColor.text, marginTop: 4, display: "block" }}>
                  {isSimulatingActive ? `${simulatedPercentage}% simulated` : `${basePercentage}% ready`}
                </span>
              </div>
            )}

            {PRESET_ROLES.map((role) => {
              const isActive = role === selectedRole && !isCustomRole;
              return (
                <button
                  key={role}
                  onClick={() => handleSelectPresetRole(role)}
                  className="flex-shrink-0 min-w-[145px] md:min-w-0 md:w-full"
                  style={{
                    textAlign: "left", padding: "10px 12px", borderRadius: 10,
                    border: `1.5px solid ${isActive ? "rgba(16,163,249,0.35)" : "var(--color-hairline)"}`,
                    background: isActive ? "rgba(16,163,249,0.12)" : "var(--color-surface-card)",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <span style={{ fontSize: 12.5, fontWeight: isActive ? 700 : 500, color: isActive ? "var(--color-primary)" : "var(--color-body)", display: "block", marginBottom: 3 }}>
                    {role}
                  </span>
                  {isActive && (
                    <span style={{ fontSize: 10, fontWeight: 700, color: activeColor.text, display: "block" }}>
                      {isSimulatingActive ? `${simulatedPercentage}% (Simulated)` : `${basePercentage}% ready`}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* ── Right Content: Dynamic Simulation Canvas ── */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            {/* Simulation Status Pill / Loading Indicator */}
            {simulatingRole && (
              <div style={{
                display: "flex", alignItems: "center", gap: 8, padding: "8px 14px",
                borderRadius: 10, background: "rgba(16,163,249,0.08)", border: "1px solid rgba(16,163,249,0.25)",
                fontSize: 12, color: "#10a3f9", fontWeight: 600
              }}>
                <IconZap size={14} />
                <span>Running AI Simulation & skill matrix calculation for {selectedRole}...</span>
              </div>
            )}

            {/* ── Main Readiness Card ── */}
            <div style={{ ...fadeIn(0.15), ...card({ overflow: "hidden", position: "relative" }) }} className="p-4 sm:p-6 md:p-7">
              {/* Ambient Role Glow */}
              <div style={{
                position: "absolute", top: -70, right: -70, width: 220, height: 220,
                borderRadius: "50%", background: activeColor.glow, filter: "blur(50px)", pointerEvents: "none"
              }} />

              <div style={{ position: "relative" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <h2 style={{ fontSize: 20, fontWeight: 700, color: "var(--color-ink)", letterSpacing: "-0.02em" }}>
                        {selectedRole}
                      </h2>
                      {isCustomRole && (
                        <span style={{ fontSize: 10, fontWeight: 800, background: "rgba(16,163,249,0.15)", color: "#10a3f9", padding: "2px 8px", borderRadius: 12 }}>
                          AI Evaluated
                        </span>
                      )}
                    </div>
                    <p style={{ fontSize: 12.5, color: "var(--color-body)", marginTop: 4, maxWidth: 580, lineHeight: 1.5 }}>
                      {simulation?.roleSummary || "Analyzing academic alignment and industry requirements..."}
                    </p>
                  </div>

                  {/* Estimated Time to Job Readiness Badge */}
                  <div style={{
                    display: "flex", flexDirection: "column", alignItems: "flex-end",
                    background: "var(--color-surface-strong)", padding: "8px 14px", borderRadius: 10, border: "1px solid var(--color-hairline)"
                  }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: "var(--color-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      Estimated Time to Job
                    </span>
                    <span style={{ fontSize: 14, fontWeight: 800, color: isSimulatingActive ? "#22c55e" : "var(--color-ink)", marginTop: 2 }}>
                      {isSimulatingActive
                        ? `~${simulation?.simulatedTimeToJobMonths || 1} Months (Accelerated)`
                        : `~${simulation?.estimatedTimeToJobMonths || 3} Months`}
                    </span>
                  </div>
                </div>

                {/* Score + Mastered vs Missing Matrix */}
                <div className="flex flex-col sm:flex-row gap-5 sm:gap-6 items-center sm:items-start flex-wrap">
                  {/* Gauge */}
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                    <CircularProgress
                      key={`${selectedRole}-${simulatedPercentage}`}
                      target={basePercentage}
                      simulatedTarget={isSimulatingActive ? simulatedPercentage : undefined}
                      color={activeColor}
                    />
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                      <span style={{
                        fontSize: 12, fontWeight: 700, color: activeColor.text, background: activeColor.bg,
                        border: `1px solid ${activeColor.border}`, padding: "3px 14px", borderRadius: 20
                      }}>
                        {isSimulatingActive ? simulation?.simulatedReadinessLabel : simulation?.readinessLabel || "Evaluating"}
                      </span>

                      {/* What-If Score Delta Badge */}
                      {isSimulatingActive && (
                        <span style={{ fontSize: 11, fontWeight: 800, color: "#22c55e", background: "rgba(34,197,94,0.15)", padding: "2px 10px", borderRadius: 12, border: "1px solid rgba(34,197,94,0.3)" }}>
                          +{scoreDelta}% Simulated Boost!
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Skills Breakdown */}
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0 w-full">

                    {/* Mastered Skills Card */}
                    <div style={{ background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.25)", borderRadius: 12, padding: "16px" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <IconCheck size={16} color="#22c55e" />
                          <span style={{ fontSize: 12, fontWeight: 800, color: "#22c55e", textTransform: "uppercase", letterSpacing: "0.07em" }}>
                            Mastered ({simulation?.matchedSkills.length || 0})
                          </span>
                        </div>
                      </div>

                      {simulation && simulation.matchedSkills.length > 0 ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: 7, maxHeight: 260, overflowY: "auto" }}>
                          {simulation.matchedSkills.map(skill => (
                            <div key={skill.name} style={{ display: "flex", flexDirection: "column", gap: 1 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                                <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#22c55e", flexShrink: 0 }} />
                                <span style={{ fontSize: 12, color: "var(--color-ink)", fontWeight: 600 }}>
                                  {skill.name}
                                </span>
                              </div>
                              {skill.matchedEvidence && (
                                <span style={{ fontSize: 10, color: "var(--color-muted)", paddingLeft: 12 }}>
                                  ↳ {skill.matchedEvidence}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p style={{ fontSize: 12, color: "var(--color-muted)", fontStyle: "italic" }}>
                          No direct coursework matches yet. Add your completed courses above.
                        </p>
                      )}
                    </div>

                    {/* Missing Skills & What-If Sandbox */}
                    <div style={{ background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.25)", borderRadius: 12, padding: "16px" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <IconCircle size={16} color="#f59e0b" />
                          <span style={{ fontSize: 12, fontWeight: 800, color: "#f59e0b", textTransform: "uppercase", letterSpacing: "0.07em" }}>
                            Missing Gaps ({simulation?.missingSkills.length || 0})
                          </span>
                        </div>
                        {isSimulatingActive && (
                          <button
                            onClick={handleResetSimulation}
                            style={{ fontSize: 10, fontWeight: 700, color: "var(--color-muted)", background: "none", border: "none", cursor: "pointer", textDecoration: "underline" }}
                          >
                            Reset
                          </button>
                        )}
                      </div>

                      {simulation && simulation.missingSkills.length > 0 ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 260, overflowY: "auto" }}>
                          {simulation.missingSkills.map(skill => {
                            const isToggled = simulatedSkills.includes(skill.name);
                            return (
                              <div
                                key={skill.name}
                                style={{
                                  display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8,
                                  padding: "5px 8px", borderRadius: 8,
                                  background: isToggled ? "rgba(34,197,94,0.12)" : "rgba(245,158,11,0.06)",
                                  border: isToggled ? "1px solid rgba(34,197,94,0.3)" : "1px solid transparent",
                                  transition: "all 0.15s ease"
                                }}
                              >
                                <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                                  <div style={{
                                    width: 5, height: 5, borderRadius: "50%",
                                    background: isToggled ? "#22c55e" : "#f59e0b", flexShrink: 0
                                  }} />
                                  <span style={{
                                    fontSize: 11.5,
                                    color: isToggled ? "#22c55e" : "var(--color-ink)",
                                    fontWeight: isToggled ? 700 : 500,
                                    textDecoration: isToggled ? "line-through" : "none",
                                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
                                  }}>
                                    {skill.name}
                                  </span>
                                </div>

                                {/* What-If Interactive Toggle */}
                                <button
                                  onClick={() => toggleSimulateSkill(skill.name)}
                                  title={isToggled ? "Click to un-simulate" : "Simulate acquiring this skill"}
                                  style={{
                                    fontSize: 10, fontWeight: 700,
                                    padding: "3px 8px", borderRadius: 6,
                                    border: `1px solid ${isToggled ? "#22c55e" : "rgba(16,163,249,0.35)"}`,
                                    background: isToggled ? "#22c55e" : "rgba(16,163,249,0.1)",
                                    color: isToggled ? "#ffffff" : "#10a3f9",
                                    cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0
                                  }}
                                >
                                  {isToggled ? "Simulated ✓" : "+ What-If"}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <IconZap color="#22c55e" size={16} />
                          <span style={{ fontSize: 12, color: "#22c55e", fontWeight: 700 }}>
                            Zero gaps! You have mastered all core competencies for {selectedRole}.
                          </span>
                        </div>
                      )}
                    </div>

                  </div>
                </div>

                {/* What-If Active Sandbox Callout Banner */}
                {isSimulatingActive && (
                  <div style={{
                    marginTop: 16, padding: "10px 14px", borderRadius: 10,
                    background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.25)",
                    display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <IconSparkles color="#22c55e" size={16} />
                      <span style={{ fontSize: 12, color: "var(--color-ink)", fontWeight: 600 }}>
                        What-If Simulation Active: <strong>{simulatedSkills.length} skill{simulatedSkills.length > 1 ? "s" : ""}</strong> simulated. Readiness boosted from <strong>{basePercentage}%</strong> to <strong style={{ color: "#22c55e" }}>{simulatedPercentage}%</strong>.
                      </span>
                    </div>
                    <button
                      onClick={handleResetSimulation}
                      style={{ fontSize: 11, fontWeight: 700, color: "var(--color-body)", background: "var(--color-surface)", border: "1px solid var(--color-hairline)", padding: "4px 10px", borderRadius: 6, cursor: "pointer" }}
                    >
                      Clear Simulation
                    </button>
                  </div>
                )}

              </div>
            </div>

            {/* ── Coursework Alignment & High Impact Electives ── */}
            {simulation && (simulation.courseworkAlignment.length > 0 || simulation.highImpactElectives.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                {/* Coursework Alignment Card */}
                {simulation.courseworkAlignment.length > 0 && (
                  <div style={{ ...fadeIn(0.2), ...card({ padding: "16px 18px" }) }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                      <IconBook color="#10a3f9" size={16} />
                      <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--color-ink)" }}>
                        Coursework Alignment
                      </h3>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {simulation.courseworkAlignment.slice(0, 4).map(course => (
                        <div key={course.courseName} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--color-ink)" }}>
                              {course.courseName}
                            </span>
                            <span style={{ fontSize: 10, fontWeight: 700, color: "#10a3f9" }}>
                              {course.relevancePercentage}% Match
                            </span>
                          </div>
                          <span style={{ fontSize: 10.5, color: "var(--color-muted)" }}>
                            Covers: {course.skillsCovered.slice(0, 3).join(", ")}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* High Impact Electives Card */}
                {simulation.highImpactElectives.length > 0 && (
                  <div style={{ ...fadeIn(0.22), ...card({ padding: "16px 18px" }) }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                      <IconZap color="#eab308" size={16} />
                      <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--color-ink)" }}>
                        High-Impact Elective Courses
                      </h3>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {simulation.highImpactElectives.slice(0, 3).map(elec => (
                        <div key={elec.courseName} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--color-ink)" }}>
                              {elec.courseName}
                            </span>
                            <span style={{ fontSize: 10, fontWeight: 800, color: "#22c55e", background: "rgba(34,197,94,0.1)", padding: "1px 6px", borderRadius: 6 }}>
                              +{elec.potentialScoreBoost}% Boost
                            </span>
                          </div>
                          <span style={{ fontSize: 10.5, color: "var(--color-muted)" }}>
                            {elec.description}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* ── Bridging Roadmap Generator Card ── */}
            <div style={{
              ...fadeIn(0.25),
              ...card({ padding: "20px 22px" }),
              borderLeft: "4px solid #10a3f9",
              background: "var(--color-surface-card)",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <IconTarget color="#10a3f9" size={18} />
                    <h3 style={{ fontSize: 15, fontWeight: 800, color: "var(--color-ink)" }}>
                      AI Bridging Roadmap
                    </h3>
                  </div>
                  <p style={{ fontSize: 12.5, color: "var(--color-body)", maxWidth: 520, lineHeight: 1.6 }}>
                    Bridge the specific gaps between your university curriculum and the demands for{" "}
                    <strong style={{ color: "var(--color-ink)" }}>{selectedRole}</strong>.
                    Generate weekly milestones, hands-on portfolio projects, and structured study topics.
                  </p>
                </div>

                <button
                  onClick={handleGeneratePlan}
                  disabled={isGeneratingPlan}
                  style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "12px 20px", borderRadius: 12, fontSize: 13, fontWeight: 700,
                    background: "var(--color-primary)",
                    color: "var(--color-on-primary)", border: "none", cursor: "pointer",
                    boxShadow: "0 6px 14px -3px rgba(16,163,249,0.35)",
                    whiteSpace: "nowrap", flexShrink: 0,
                    opacity: isGeneratingPlan ? 0.7 : 1
                  }}
                >
                  <IconSparkles color="#ffffff" size={16} />
                  {isGeneratingPlan ? "Generating Plan..." : (generatedPlan ? "Regenerate Plan" : "Generate Plan")}
                  {!isGeneratingPlan && <IconArrowRight size={15} />}
                </button>
              </div>

              {/* Missing Skills Pill Preview */}
              {simulation && simulation.missingSkills.length > 0 && !generatedPlan && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: "var(--color-muted)", alignSelf: "center", textTransform: "uppercase" }}>
                    Skills to Bridge:
                  </span>
                  {simulation.missingSkills.map(s => (
                    <span
                      key={s.name}
                      style={{
                        fontSize: 11, fontWeight: 600, color: "#10a3f9",
                        background: "rgba(16,163,249,0.1)", border: "1px solid rgba(16,163,249,0.25)",
                        padding: "3px 9px", borderRadius: 14
                      }}
                    >
                      {s.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* ── Render Generated Bridging Plan ── */}
            {generatedPlan && (
              <div style={{ ...fadeIn(0.3), ...card({ padding: "22px 24px" }) }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 18, borderBottom: "1px solid var(--color-hairline)", paddingBottom: 16 }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <h3 style={{ fontSize: 17, fontWeight: 800, color: "var(--color-ink)" }}>
                        {generatedPlan.targetRole} Bridging Roadmap
                      </h3>
                      <span style={{ fontSize: 11, fontWeight: 700, background: "rgba(16,163,249,0.12)", color: "#10a3f9", padding: "2px 8px", borderRadius: 10 }}>
                        {generatedPlan.estimatedTotalWeeks} Weeks • {generatedPlan.weeklyCommitmentHours} hrs/wk
                      </span>
                    </div>
                    <p style={{ fontSize: 12.5, color: "var(--color-body)", marginTop: 6, maxWidth: 640, lineHeight: 1.5 }}>
                      {generatedPlan.overview}
                    </p>
                  </div>

                  {/* Export / Link to Study Path */}
                  <div style={{ display: "flex", gap: 8 }}>
                    {!exportedPlanId ? (
                      <button
                        onClick={handleExportToStudyPath}
                        disabled={isExportingPlan}
                        style={{
                          display: "flex", alignItems: "center", gap: 6,
                          padding: "8px 14px", borderRadius: 8, fontSize: 12, fontWeight: 700,
                          background: "#22c55e", color: "#ffffff", border: "none", cursor: "pointer",
                          boxShadow: "0 4px 10px -2px rgba(34,197,94,0.3)",
                          opacity: isExportingPlan ? 0.7 : 1
                        }}
                      >
                        <IconBook size={14} />
                        {isExportingPlan ? "Exporting..." : "Export to Study Path"}
                      </button>
                    ) : (
                      <Link
                        href={`/study-path/${exportedPlanId}`}
                        style={{
                          display: "flex", alignItems: "center", gap: 6,
                          padding: "8px 14px", borderRadius: 8, fontSize: 12, fontWeight: 700,
                          background: "#22c55e", color: "#ffffff", textDecoration: "none"
                        }}
                      >
                        <IconExternal size={14} /> View in Study Path
                      </Link>
                    )}
                  </div>
                </div>

                {/* Phased Milestones */}
                <div style={{ marginBottom: 20 }}>
                  <h4 style={{ fontSize: 13, fontWeight: 800, color: "var(--color-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12 }}>
                    Phased Milestones
                  </h4>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {generatedPlan.milestones.map((m, idx) => (
                      <div
                        key={m.phase}
                        style={{
                          background: "var(--color-surface-strong)", border: "1px solid var(--color-hairline)",
                          borderRadius: 10, padding: "14px 16px"
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                          <span style={{ fontSize: 11, fontWeight: 800, color: "#10a3f9", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                            {m.phase}
                          </span>
                          <span style={{ fontSize: 11, color: "var(--color-muted)" }}>
                            {m.durationWeeks} Weeks
                          </span>
                        </div>
                        <h5 style={{ fontSize: 14, fontWeight: 700, color: "var(--color-ink)", marginBottom: 8 }}>
                          {m.title}
                        </h5>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3" style={{ marginTop: 8 }}>
                          <div>
                            <span style={{ fontSize: 10, fontWeight: 700, color: "var(--color-muted)", textTransform: "uppercase" }}>
                              Topics & Focus
                            </span>
                            <ul style={{ marginTop: 4, paddingLeft: 14, fontSize: 11.5, color: "var(--color-body)", lineHeight: 1.6 }}>
                              {m.topics.map(t => <li key={t}>{t}</li>)}
                            </ul>
                          </div>
                          <div>
                            <span style={{ fontSize: 10, fontWeight: 700, color: "var(--color-muted)", textTransform: "uppercase" }}>
                              Key Deliverables
                            </span>
                            <ul style={{ marginTop: 4, paddingLeft: 14, fontSize: 11.5, color: "#22c55e", lineHeight: 1.6 }}>
                              {m.deliverables.map(d => <li key={d}>{d}</li>)}
                            </ul>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Portfolio Projects */}
                {generatedPlan.portfolioProjects.length > 0 && (
                  <div>
                    <h4 style={{ fontSize: 13, fontWeight: 800, color: "var(--color-muted)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12 }}>
                      Recommended Portfolio Projects
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {generatedPlan.portfolioProjects.map(proj => (
                        <div
                          key={proj.title}
                          style={{
                            background: "var(--color-surface-strong)", border: "1px solid var(--color-hairline)",
                            borderRadius: 10, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 6
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <h5 style={{ fontSize: 13.5, fontWeight: 700, color: "var(--color-ink)" }}>
                              {proj.title}
                            </h5>
                            <span style={{ fontSize: 10, fontWeight: 700, color: "#10a3f9", background: "rgba(16,163,249,0.1)", padding: "1px 6px", borderRadius: 4 }}>
                              {proj.difficulty}
                            </span>
                          </div>
                          <p style={{ fontSize: 11.5, color: "var(--color-body)", lineHeight: 1.5 }}>
                            {proj.description}
                          </p>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 4 }}>
                            {proj.skillsDemonstrated.map(s => (
                              <span key={s} style={{ fontSize: 10, fontWeight: 600, color: "var(--color-muted)", background: "var(--color-surface)", padding: "2px 6px", borderRadius: 4 }}>
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            )}

          </div>
        </div>
      </div>
    </main>
  );
}
