"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent, InputHTMLAttributes, ReactNode } from "react";
import type { SandboxStudyMode } from "@/lib/types";

// ── Icons ────────────────────────────────────────────────────────────────────
const IconTarget  = ({ color = "var(--accent-primary)", size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>
  </svg>
);
const IconDice    = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="2" width="20" height="20" rx="3"/>
    <circle cx="8"  cy="8"  r="1.2" fill="currentColor"/><circle cx="16" cy="8"  r="1.2" fill="currentColor"/>
    <circle cx="8"  cy="16" r="1.2" fill="currentColor"/><circle cx="16" cy="16" r="1.2" fill="currentColor"/>
    <circle cx="12" cy="12" r="1.2" fill="currentColor"/>
  </svg>
);
const IconCopy    = ({ size = 15 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
  </svg>
);
const IconStar    = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="none">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
  </svg>
);
const IconEdit    = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
  </svg>
);
const IconCheck   = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

// ── Data ─────────────────────────────────────────────────────────────────────
const MODES: Array<{ value: SandboxStudyMode; label: string }> = [
  { value: "concept-refresh",  label: "Concept Refresh" },
  { value: "formula-drill",    label: "Formula Drill" },
  { value: "past-paper",       label: "Past-Paper Style" },
  { value: "flashcards",       label: "Flashcards" },
  { value: "mistake-fix",      label: "Common Mistakes" },
  { value: "compare-contrast", label: "Compare & Contrast" },
  { value: "case-study",       label: "Case Study" },
  { value: "step-by-step",     label: "Step-by-Step Solution" },
];

const MODE_TIPS: Record<string, string> = {
  "concept-refresh":  "Summarize key concepts in a concise way.",
  "formula-drill":    "Focus on formulas and provide worked examples.",
  "past-paper":       "Create exam-style questions and answers.",
  "flashcards":       "Generate Q&A pairs for quick review.",
  "mistake-fix":      "List common mistakes and how to fix them.",
  "compare-contrast": "Highlight similarities and differences with examples.",
  "case-study":       "Analyze a scenario and give recommendations.",
  "step-by-step":     "Break down the solution into clear steps.",
};

const MODE_HINTS: Record<string, string> = {
  "concept-refresh":  "Key ideas, concisely",
  "formula-drill":    "Formulae + worked examples",
  "past-paper":       "Exam-format questions",
  "flashcards":       "Quick Q&A cards",
  "mistake-fix":      "Errors & how to fix them",
  "compare-contrast": "Side-by-side analysis",
  "case-study":       "Scenario analysis",
  "step-by-step":     "Guided solution walkthrough",
};

type ConstraintsState = {
  bullets: boolean;
  sentences: number;
  hints: boolean;
  rubric: boolean;
};

type AnswerFormat = "paragraph" | "list" | "table" | "diagram";
type Difficulty = "easy" | "medium" | "hard";
type RecapStyle = "one-line" | "summary" | "none";

// ── Helpers ───────────────────────────────────────────────────────────────────
function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ── Shared styles ─────────────────────────────────────────────────────────────
const card = (extra = {}) => ({
  background: "var(--color-surface-card)", borderRadius: 16,
  border: "1px solid var(--color-hairline)", boxShadow: "var(--shadow-sm)",
  ...extra,
});

const inputStyle = {
  width: "100%", padding: "9px 12px",
  background: "var(--color-surface-card)", border: "1px solid var(--color-hairline-strong)",
  borderRadius: 10, fontSize: 13, color: "var(--color-ink)",
  fontFamily: "inherit", outline: "none",
  transition: "border-color 0.15s",
};

const labelStyle = { fontSize: 11, fontWeight: 700, color: "var(--color-muted)", textTransform: "uppercase" as const, letterSpacing: "0.07em", marginBottom: 5, display: "block" };

// ── Field components ──────────────────────────────────────────────────────────
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <span style={labelStyle}>{label}</span>
      {children}
    </div>
  );
}

function Select<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: Array<{ value: T; label: string }>;
}) {
  return (
    <Field label={label}>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}
        style={inputStyle}
        onFocus={e => e.target.style.borderColor = "var(--color-primary)"}
        onBlur={e => e.target.style.borderColor = "var(--color-hairline-strong)"}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Field>
  );
}

function Input({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field label={label}>
      <input {...props} style={inputStyle}
        onFocus={e => e.target.style.borderColor = "var(--color-primary)"}
        onBlur={e => e.target.style.borderColor = "var(--color-hairline-strong)"} />
    </Field>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", userSelect: "none" }}>
      <div style={{ position: "relative", width: 36, height: 20, flexShrink: 0 }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: 99, background: checked ? "var(--color-primary)" : "var(--color-hairline-strong)", transition: "background 0.2s" }} />
        <div style={{ position: "absolute", top: 2, left: checked ? 18 : 2, width: 16, height: 16, borderRadius: "50%", background: "#ffffff", boxShadow: "0 1px 4px rgba(0,0,0,.15)", transition: "left 0.2s" }} />
        <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} style={{ position: "absolute", opacity: 0, width: 0, height: 0 }} />
      </div>
      <span style={{ fontSize: 13, fontWeight: 500, color: "var(--color-body)" }}>{label}</span>
    </label>
  );
}

// ── Copy button ───────────────────────────────────────────────────────────────
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch {}
  };
  return (
    <button onClick={copy} style={{
      display: "flex", alignItems: "center", gap: 6,
      padding: "6px 14px", borderRadius: 8, fontSize: 12, fontWeight: 700,
      background: copied ? "rgba(34,197,94,0.12)" : "var(--accent-primary)",
      color: copied ? "#22c55e" : "#fff",
      border: copied ? "1px solid rgba(34,197,94,0.35)" : "none",
      cursor: "pointer", transition: "all 0.2s",
    }}>
      {copied ? <><IconCheck size={13}/> Copied!</> : <><IconCopy size={13}/> Copy</>}
    </button>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function SandboxPage() {
  const [studyMode,          setStudyMode]          = useState<SandboxStudyMode>("concept-refresh");
  const [studyTopic,         setStudyTopic]         = useState("");
  const [customInstructions, setCustomInstructions] = useState("");
  const [answerFormat,       setAnswerFormat]       = useState<AnswerFormat>("paragraph");
  const [difficulty,         setDifficulty]         = useState<Difficulty>("medium");
  const [includeExamples,    setIncludeExamples]    = useState(true);
  const [includeReferences,  setIncludeReferences]  = useState(false);
  const [followUpCount,      setFollowUpCount]      = useState(1);
  const [recapStyle,         setRecapStyle]         = useState<RecapStyle>("one-line");
  const [constraints,        setConstraints]        = useState<ConstraintsState>({ bullets: true, sentences: 5, hints: true, rubric: true });
  const [builtPrompt,        setBuiltPrompt]        = useState("");
  const [editingPrompt,      setEditingPrompt]      = useState<string | null>(null);
  const [favorites,          setFavorites]          = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = window.localStorage.getItem("sandbox_favorite_prompts");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isBuildingPrompt,   setIsBuildingPrompt]   = useState(false);
  const [buildError,         setBuildError]         = useState<string | null>(null);

  // Lab state — preserved, unchanged
  const [labStatus, setLabStatus] = useState<"checking" | "online" | "offline">("checking");
  const [labStatusMessage, setLabStatusMessage] = useState("");
  const [labBackend, setLabBackend] = useState<"mini-gpt" | "karpathy">("mini-gpt");
  const [labTrainLoading, setLabTrainLoading] = useState(false);
  const [labGenerateLoading, setLabGenerateLoading] = useState(false);
  const [labTrainResponse, setLabTrainResponse] = useState<Record<string, unknown> | null>(null);
  const [labGeneratedText, setLabGeneratedText] = useState("");
  const [labPrompt, setLabPrompt] = useState("quantum");
  const [labEpochs, setLabEpochs] = useState(300);
  const [labLearningRate, setLabLearningRate] = useState(0.001);

  const checkLabStatus = async () => {
    setLabStatus("checking");
    setLabStatusMessage("");
    try {
      const response = await fetch("/api/mini-gpt?endpoint=health");
      const data = await response.json();
      if (response.ok) {
        setLabStatus("online");
        setLabStatusMessage(typeof data?.status === "string" ? data.status : "Mini GPT server reachable");
      } else {
        setLabStatus("offline");
        setLabStatusMessage(data?.error || "Mini GPT server unavailable");
      }
    } catch {
      setLabStatus("offline");
      setLabStatusMessage("Mini GPT server unavailable");
    }
  };

  const runLabTrain = async () => {
    setLabTrainLoading(true);
    setLabTrainResponse(null);
    try {
      const response =
        labBackend === "mini-gpt"
          ? await fetch("/api/mini-gpt?endpoint=train", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ n_steps: labEpochs, learning_rate: labLearningRate }),
            })
          : await fetch("/api/mini-gpt-karpathy", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ endpoint: "train", num_steps: labEpochs, learning_rate: labLearningRate }),
            });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Training failed");
      }
      setLabTrainResponse(data);
      await checkLabStatus();
    } catch (e) {
      setLabTrainResponse({ error: e instanceof Error ? e.message : "Training failed" });
    } finally {
      setLabTrainLoading(false);
    }
  };

  const runLabGenerate = async () => {
    setLabGenerateLoading(true);
    setLabGeneratedText("");
    try {
      const response =
        labBackend === "mini-gpt"
          ? await fetch("/api/mini-gpt?endpoint=generate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ prompt: labPrompt, max_tokens: 120, temperature: 0.8 }),
            })
          : await fetch("/api/mini-gpt-karpathy", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ endpoint: "generate", temperature: 0.8, num_samples: 8 }),
            });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Generation failed");
      }
      setLabGeneratedText(data?.generated_text || data?.text || JSON.stringify(data));
    } catch (e) {
      setLabGeneratedText(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setLabGenerateLoading(false);
    }
  };

  useEffect(() => {
    checkLabStatus();
  }, []);

  useEffect(() => {
    if (labBackend === "karpathy") {
      setLabStatus("online");
      setLabStatusMessage("Karpathy backend does not expose health endpoint; use Train/Generate to validate.");
    } else {
      checkLabStatus();
    }
  }, [labBackend]);

  useEffect(() => {
    try {
      window.localStorage.setItem("sandbox_favorite_prompts", JSON.stringify(favorites));
    } catch {
      // no-op when localStorage is unavailable
    }
  }, [favorites]);

  const con = <K extends keyof ConstraintsState>(key: K, val: ConstraintsState[K]) =>
    setConstraints((c) => ({ ...c, [key]: val }));

  // ── Build prompt via API ──
  const handleBuild = async () => {
    if (!studyTopic.trim()) {
      setBuildError("Please enter a topic before building the prompt.");
      return;
    }
    setBuildError(null);
    setIsBuildingPrompt(true);
    setBuiltPrompt("");
    setEditingPrompt(null);

    try {
      const res = await fetch("/api/sandbox/build-prompt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: studyMode,
          topic: studyTopic,
          difficulty,
          answerFormat,
          sentences: constraints.sentences,
          bullets: constraints.bullets,
          hints: constraints.hints,
          rubric: constraints.rubric,
          includeExamples,
          includeReferences,
          followUpCount,
          recapStyle,
          customInstructions,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to generate prompt");
      }
      setBuiltPrompt(data.prompt);
    } catch (e: any) {
      setBuildError(e.message || "Something went wrong. Please try again.");
    } finally {
      setIsBuildingPrompt(false);
    }
  };

  const handleRandomize = () => {
    setAnswerFormat(randomFrom(["paragraph","list","table","diagram"]));
    setDifficulty(randomFrom(["easy","medium","hard"]));
    setStudyMode(randomFrom(MODES.map((m) => m.value as SandboxStudyMode)));
    setConstraints({ bullets: Math.random()>.5, hints: Math.random()>.5, rubric: Math.random()>.5, sentences: Math.floor(Math.random()*7)+2 });
    setIncludeExamples(Math.random()>.5);
    setIncludeReferences(Math.random()>.5);
    setFollowUpCount(Math.floor(Math.random()*3));
    setRecapStyle(randomFrom(["one-line","summary","none"]));
    setCustomInstructions("");
  };

  const currentPrompt = editingPrompt ?? builtPrompt;

  return (
    <div style={{ fontFamily: "'Plus Jakarta Sans','Segoe UI',sans-serif", background: "var(--color-canvas)", minHeight: "100vh", padding: "32px 24px" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        button:focus, input:focus, select:focus, textarea:focus { outline: none; }
        select, input[type="number"] { appearance: none; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-thumb { background: var(--color-hairline-strong); border-radius: 4px; }
      `}</style>

      <div style={{ maxWidth: 820, margin: "0 auto" }}>

        {/* ── Header ── */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28, flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: "var(--accent-primary)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 12px rgba(130,81,238,.3)", flexShrink: 0 }}>
              <IconTarget color="#fff" size={20} />
            </div>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--color-ink)", letterSpacing: "-0.02em" }}>Exam Prompt Builder</h1>
              <p style={{ fontSize: 13, color: "var(--color-muted)", marginTop: 2 }}>Build focused, rubric-aligned prompts for exam prep.</p>
            </div>
          </div>
          <span style={{ fontSize: 11, fontWeight: 800, color: "var(--color-primary)", background: "var(--accent-purple-dim)", border: "1px solid rgba(130,81,238,0.3)", padding: "4px 12px", borderRadius: 20, letterSpacing: "0.06em", textTransform: "uppercase" }}>
            Prompt Maker
          </span>
        </div>

        {/* ── Study Builder ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Builder card */}
          <div style={card({ padding: "24px" })}>

            {/* Inline description — replaces About tab */}
            <div style={{
              background: "rgba(130,81,238,0.06)",
              border: "1px solid rgba(130,81,238,0.18)",
              borderRadius: 10,
              padding: "10px 14px",
              marginBottom: 20,
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
            }}>
              <span style={{ fontSize: 14, marginTop: 1, flexShrink: 0 }}>💡</span>
              <p style={{ fontSize: 12, color: "var(--color-body)", lineHeight: 1.6 }}>
                This tool <strong style={{ color: "var(--accent-primary)", fontWeight: 600 }}>
                builds the prompt</strong> — not the answer. Configure your topic, mode, and
                constraints below, then click <strong style={{ color: "var(--accent-primary)", fontWeight: 600 }}>
                Build Prompt</strong> to get a ready-to-paste prompt for the Study AI.
              </p>
            </div>

            {/* Tip row */}
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              background: "var(--color-surface-strong)", border: "1px solid var(--color-hairline)",
              borderRadius: 9, padding: "9px 13px", marginBottom: 20, gap: 12, flexWrap: "wrap",
            }}>
              <p style={{ fontSize: 12, color: "var(--color-muted)", flex: 1 }}>
                <span style={{ color: "var(--color-warning)", fontWeight: 700, marginRight: 6 }}>TIP</span>
                {MODE_TIPS[studyMode]}
              </p>
              <button onClick={handleRandomize} style={{
                display: "flex", alignItems: "center", gap: 6,
                fontSize: 12, fontWeight: 700, color: "var(--color-body)",
                background: "var(--color-surface-card)", border: "1px solid var(--color-hairline-strong)",
                borderRadius: 8, padding: "6px 14px", cursor: "pointer", flexShrink: 0,
              }}>
                <IconDice size={14} /> Randomize
              </button>
            </div>

            {/* Study mode cards */}
            <p style={{ fontSize: 10, fontWeight: 700, color: "var(--color-muted)", letterSpacing: "0.06em", marginBottom: 10 }}>
              STUDY MODE
            </p>
            <div style={{
              display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20,
            }}>
              {MODES.map((m) => (
                <button
                  key={m.value}
                  onClick={() => setStudyMode(m.value)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 9,
                    border: `1px solid ${studyMode === m.value ? "var(--color-primary)" : "var(--color-hairline)"}`,
                    background: studyMode === m.value ? "var(--accent-purple-dim)" : "var(--color-surface-strong)",
                    cursor: "pointer",
                    transition: "all 0.15s",
                    textAlign: "left" as const,
                  }}
                >
                  <div style={{
                    fontSize: 12.5, fontWeight: 600, marginBottom: 2,
                    color: studyMode === m.value ? "var(--color-primary)" : "var(--color-ink)",
                  }}>
                    {m.label}
                  </div>
                  <div style={{
                    fontSize: 10,
                    color: studyMode === m.value ? "var(--color-primary)" : "var(--color-muted)",
                  }}>
                    {MODE_HINTS[m.value]}
                  </div>
                </button>
              ))}
            </div>

            <h2 style={{ fontSize: 15, fontWeight: 800, color: "var(--color-ink)", marginBottom: 4 }}>Configure Your Prompt</h2>
            <p style={{ fontSize: 12, color: "var(--color-muted)", marginBottom: 20 }}>
              Build a focused, exam-style prompt you can paste into the main Study AI.
            </p>

            {/* Form grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 14 }}>
              <Input label="Topic / Chapter" value={studyTopic} onChange={(e: ChangeEvent<HTMLInputElement>) => setStudyTopic(e.target.value)}
                placeholder="e.g. Photosynthesis, Derivatives…" />
              <Input label="Custom Instructions" value={customInstructions} onChange={(e: ChangeEvent<HTMLInputElement>) => setCustomInstructions(e.target.value)}
                placeholder="Any extra keywords…" />
              <Select label="Answer Format" value={answerFormat} onChange={setAnswerFormat}
                options={[{value:"paragraph",label:"Paragraph"},{value:"list",label:"List"},{value:"table",label:"Table"},{value:"diagram",label:"Diagram"}]} />
              <Select label="Difficulty" value={difficulty} onChange={setDifficulty}
                options={[{value:"easy",label:"Easy"},{value:"medium",label:"Medium"},{value:"hard",label:"Hard"}]} />
              <Input label="Answer Length (sentences)" type="number" min={1} max={10}
                value={constraints.sentences} onChange={(e: ChangeEvent<HTMLInputElement>) => con("sentences", Number(e.target.value))} />
              <Input label="Follow-up Questions" type="number" min={0} max={5}
                value={followUpCount} onChange={(e: ChangeEvent<HTMLInputElement>) => setFollowUpCount(Number(e.target.value))} />
              <Select label="Recap Style" value={recapStyle} onChange={setRecapStyle}
                options={[{value:"one-line",label:"One-line"},{value:"summary",label:"Summary"},{value:"none",label:"None"}]} />
            </div>

            {/* Toggles */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 12, marginTop: 18, padding: "16px", background: "var(--color-surface-strong)", borderRadius: 12, border: "1px solid var(--color-hairline)" }}>
              <Toggle checked={includeExamples}      onChange={setIncludeExamples}   label="Include Examples" />
              <Toggle checked={includeReferences}    onChange={setIncludeReferences} label="Include References" />
              <Toggle checked={constraints.bullets}  onChange={(v: boolean) => con("bullets", v)}  label="Bullet-only Answers" />
              <Toggle checked={constraints.hints}    onChange={(v: boolean) => con("hints", v)}    label="Hint-first (Reveal Gradually)" />
              <Toggle checked={constraints.rubric}   onChange={(v: boolean) => con("rubric", v)}   label="Rubric-style Critique" />
            </div>

            {/* Build error */}
            {buildError && (
              <p style={{ fontSize: 12, color: "var(--color-error)", marginTop: 14, marginBottom: -6 }}>
                ⚠ {buildError}
              </p>
            )}

            {/* Build button */}
            <button
              onClick={handleBuild}
              disabled={isBuildingPrompt || !studyTopic.trim()}
              style={{
                marginTop: 20, width: "100%", padding: "13px",
                background: isBuildingPrompt || !studyTopic.trim()
                  ? "rgba(130,81,238,0.35)"
                  : "var(--accent-primary)",
                color: "#fff",
                fontSize: 14, fontWeight: 700,
                border: "none", borderRadius: 12,
                cursor: isBuildingPrompt || !studyTopic.trim() ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                transition: "background 0.15s",
              }}
            >
              {isBuildingPrompt
                ? <><span className="copilot-spinner" style={{ width: 16, height: 16 }} /> Building prompt...</>
                : <><IconTarget color="#fff" size={16} /> Build Prompt</>
              }
            </button>
          </div>

          {/* Loading skeleton */}
          {isBuildingPrompt && (
            <div style={{
              background: "var(--color-surface-card)", border: "1px solid var(--color-hairline)",
              borderRadius: 16, padding: 20, marginTop: 0,
            }}>
              <div style={{ height: 12, width: "30%", background: "var(--color-hairline)", borderRadius: 6, marginBottom: 14 }} />
              {[100, 85, 92, 70].map((w, i) => (
                <div key={i} style={{
                  height: 10, width: `${w}%`, background: "var(--color-surface-strong)",
                  borderRadius: 5, marginBottom: 10,
                  animation: "pulse 1.5s ease-in-out infinite",
                  animationDelay: `${i * 0.1}s`,
                }} />
              ))}
            </div>
          )}

          {/* Generated prompt box */}
          {builtPrompt && (
            <div style={card({ padding: "20px" })}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
                <h3 style={{ fontSize: 13, fontWeight: 800, color: "var(--color-ink)" }}>Generated Prompt</h3>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <button onClick={() => setEditingPrompt(editingPrompt !== null ? null : builtPrompt)} style={{
                    display: "flex", alignItems: "center", gap: 5, padding: "6px 12px", borderRadius: 8,
                    fontSize: 12, fontWeight: 600, color: "var(--color-body)",
                    background: "var(--color-surface-card)", border: "1px solid var(--color-hairline-strong)", cursor: "pointer",
                  }}>
                    <IconEdit size={13}/> {editingPrompt !== null ? "Cancel" : "Edit"}
                  </button>
                  {editingPrompt !== null && (
                    <button onClick={() => { setBuiltPrompt(editingPrompt); setEditingPrompt(null); }} style={{
                      display: "flex", alignItems: "center", gap: 5, padding: "6px 12px", borderRadius: 8,
                      fontSize: 12, fontWeight: 700, color: "#fff",
                      background: "var(--accent-primary)", border: "none", cursor: "pointer",
                    }}>
                      <IconCheck size={13}/> Save
                    </button>
                  )}
                  <CopyButton text={currentPrompt} />
                  <button onClick={() => { if (!favorites.includes(currentPrompt)) setFavorites(f => [...f, currentPrompt]); }} style={{
                    display: "flex", alignItems: "center", gap: 5, padding: "6px 12px", borderRadius: 8,
                    fontSize: 12, fontWeight: 700, color: "var(--color-primary)",
                    background: "var(--accent-purple-dim)", border: "1px solid rgba(130,81,238,0.3)", cursor: "pointer",
                  }}>
                    <IconStar size={12}/> Save
                  </button>
                </div>
              </div>

              {editingPrompt !== null ? (
                <textarea value={editingPrompt} onChange={(e) => setEditingPrompt(e.target.value)}
                  style={{ width: "100%", minHeight: 100, padding: "12px", background: "var(--color-surface-card)", border: "1px solid var(--color-primary)", borderRadius: 10, fontSize: 13, color: "var(--color-ink)", fontFamily: "inherit", lineHeight: 1.6, resize: "vertical" }} />
              ) : (
                <div style={{ background: "var(--color-surface-strong)", border: "1px solid var(--color-hairline)", borderRadius: 10, padding: "14px", fontSize: 13, color: "var(--color-ink)", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
                  {builtPrompt}
                </div>
              )}
            </div>
          )}

          {/* Favorites */}
          {favorites.length > 0 && (
            <div style={card({ padding: "20px" })}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, gap: 8 }}>
                <h3 style={{ fontSize: 13, fontWeight: 800, color: "var(--color-ink)", display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ color: "var(--color-primary)" }}><IconStar size={14}/></span> Saved Prompts
                </h3>
                <button
                  onClick={() => setFavorites([])}
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: "var(--color-muted)",
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                  }}
                  title="Clear all favorites"
                >
                  Clear all
                </button>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {favorites.map((fp, i) => (
                  <div key={i} style={{ background: "var(--color-surface-strong)", border: "1px solid var(--color-hairline)", borderRadius: 10, padding: "12px 14px" }}>
                    <p style={{ fontSize: 12, color: "var(--color-ink)", lineHeight: 1.6, marginBottom: 10 }}>{fp}</p>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={() => { setBuiltPrompt(fp); setEditingPrompt(null); }} style={{
                        fontSize: 12, fontWeight: 700, color: "#fff",
                        background: "var(--accent-primary)",
                        border: "none", borderRadius: 8, padding: "5px 14px", cursor: "pointer",
                      }}>Use</button>
                      <CopyButton text={fp} />
                      <button onClick={() => setFavorites(f => f.filter((_, j) => j !== i))} style={{
                        fontSize: 12, fontWeight: 600, color: "var(--color-body)",
                        background: "var(--color-surface-card)", border: "1px solid var(--color-hairline-strong)",
                        borderRadius: 8, padding: "5px 12px", cursor: "pointer",
                      }}>Remove</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}