"use client";

import React, { useState, useEffect, useMemo, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import type { SandboxStudyMode } from "@/lib/types";
import styles from "./sandbox.module.css";

// ── Icons ────────────────────────────────────────────────────────────────────
const IconTerminal = ({ size = 20, color = "#8251ee" }: { size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="4 17 10 11 4 5" />
    <line x1="12" y1="19" x2="20" y2="19" />
  </svg>
);

const IconDice = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="2" width="20" height="20" rx="3" />
    <circle cx="8" cy="8" r="1.2" fill="currentColor" />
    <circle cx="16" cy="8" r="1.2" fill="currentColor" />
    <circle cx="8" cy="16" r="1.2" fill="currentColor" />
    <circle cx="16" cy="16" r="1.2" fill="currentColor" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" />
  </svg>
);

const IconCopy = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </svg>
);

const IconCheck = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const IconStar = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="none">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

const IconEdit = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const IconArrowUpRight = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="7" y1="17" x2="17" y2="7" />
    <polyline points="7 7 17 7 17 17" />
  </svg>
);

const IconTrash = ({ size = 13 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </svg>
);

// ── Modes & Preset Data ──────────────────────────────────────────────────────
const MODES: Array<{ value: SandboxStudyMode; label: string; icon: string; hint: string }> = [
  { value: "concept-refresh",  label: "Concept Refresh",      icon: "🧠", hint: "Key ideas, core definitions" },
  { value: "formula-drill",    label: "Formula Drill",        icon: "📐", hint: "Worked examples & derivations" },
  { value: "past-paper",       label: "Past-Paper Style",     icon: "📝", hint: "Exam questions & marking rubric" },
  { value: "flashcards",       label: "Flashcards",           icon: "🗂️", hint: "High-yield Q&A pairs" },
  { value: "mistake-fix",      label: "Common Mistakes",      icon: "⚠️", hint: "Trap pitfalls & model fixes" },
  { value: "compare-contrast", label: "Compare & Contrast",   icon: "⚖️", hint: "Side-by-side analytical table" },
  { value: "case-study",       label: "Case Study",           icon: "🔍", hint: "Applied scenarios & verdicts" },
  { value: "step-by-step",     label: "Step-by-Step",         icon: "🪜", hint: "Guided end-to-end breakdown" },
];

const MODE_DESCRIPTIONS: Record<string, string> = {
  "concept-refresh":  "a concise concept refresh covering key ideas and definitions",
  "formula-drill":    "formula drilling with worked examples and derivations",
  "past-paper":       "past-paper style exam questions with model answers and marking scheme",
  "flashcards":       "flashcard-style Q&A pairs for rapid revision",
  "mistake-fix":      "common student mistakes on this topic and how to fix each one",
  "compare-contrast": "a structured compare-and-contrast explanation with examples",
  "case-study":       "a case study analysis with recommendations",
  "step-by-step":     "a step-by-step solution walkthrough",
};

const SAMPLE_PRESETS = [
  "OS: Deadlocks",
  "DSA: Red-Black Trees",
  "Thermodynamics: Entropy",
  "Macro: IS-LM Curve",
  "Linear Algebra: SVD",
  "Organic: SN1 vs SN2",
];

type DepthOption = "concise" | "standard" | "comprehensive";
type AnswerFormat = "paragraph" | "list" | "table" | "diagram";
type Difficulty = "easy" | "medium" | "hard";
type RecapStyle = "one-line" | "summary" | "none";

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export default function SandboxPage() {
  const router = useRouter();

  // ── State ──────────────────────────────────────────────────────────────────
  const [studyMode,          setStudyMode]          = useState<SandboxStudyMode>("concept-refresh");
  const [studyTopic,         setStudyTopic]         = useState("Operating Systems: Deadlocks");
  const [customInstructions, setCustomInstructions] = useState("");
  const [answerFormat,       setAnswerFormat]       = useState<AnswerFormat>("list");
  const [difficulty,         setDifficulty]         = useState<Difficulty>("medium");
  const [depthOption,        setDepthOption]        = useState<DepthOption>("standard");
  const [followUpCount,      setFollowUpCount]      = useState(1);
  const [recapStyle,         setRecapStyle]         = useState<RecapStyle>("one-line");

  // Guardrail Toggles
  const [includeExamples,    setIncludeExamples]    = useState(true);
  const [includeReferences,  setIncludeReferences]  = useState(false);
  const [bulletOnly,         setBulletOnly]         = useState(true);
  const [hintsFirst,         setHintsFirst]         = useState(true);
  const [rubricCritique,     setRubricCritique]     = useState(true);

  // Prompt states
  const [builtPrompt,        setBuiltPrompt]        = useState("");
  const [editingPrompt,      setEditingPrompt]      = useState<string | null>(null);
  const [isBuildingPrompt,   setIsBuildingPrompt]   = useState(false);
  const [buildError,         setBuildError]         = useState<string | null>(null);
  const [copied,             setCopied]             = useState(false);

  // Favorites library
  const [favorites, setFavorites] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = window.localStorage.getItem("sandbox_favorite_prompts");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem("sandbox_favorite_prompts", JSON.stringify(favorites));
    } catch {}
  }, [favorites]);

  // Map depthOption to sentence counts for the LLM
  const sentenceCount = useMemo(() => {
    switch (depthOption) {
      case "concise": return 4;
      case "standard": return 6;
      case "comprehensive": return 10;
    }
  }, [depthOption]);

  // Compile real-time template preview when no API prompt is generated yet
  const livePreview = useMemo(() => {
    const topicName = studyTopic.trim() || "[Specify Topic / Chapter]";
    const modeDesc = MODE_DESCRIPTIONS[studyMode] || "a focused academic breakdown";
    
    const constraints: string[] = [
      `- Target Level: ${difficulty.toUpperCase()}`,
      `- Presentation Structure: ${answerFormat.toUpperCase()}`,
      `- Length Budget: ~${sentenceCount} sentences`,
      bulletOnly ? "- Restrict output to concise bullet points only (no long prose)" : null,
      hintsFirst ? "- Socratic scaffolding: provide guiding hints before revealing full solutions" : null,
      includeExamples ? "- Include at least one concrete exam-grade worked example" : null,
      includeReferences ? "- Provide authoritative academic text references and reading pointers" : null,
      recapStyle === "one-line" ? "- End with a single-line high-yield exam punchline" : recapStyle === "summary" ? "- End with a 2-sentence key takeaway summary" : null,
      rubricCritique ? "- Conclude with a rigorous self-marking grading rubric (Clarity, Correctness, Rigor)" : null,
      followUpCount > 0 ? `- Append ${followUpCount} exam-style test question${followUpCount > 1 ? "s" : ""} to assess mastery` : null,
      customInstructions.trim() ? `- Focus Directive: ${customInstructions.trim()}` : null,
    ].filter(Boolean) as string[];

    return `You are a distinguished university professor and academic exam tutor.\nCreate ${modeDesc} for the subject topic: "${topicName}".\n\nAdhere strictly to the following parameters:\n${constraints.join("\n")}`;
  }, [
    studyTopic,
    studyMode,
    difficulty,
    answerFormat,
    sentenceCount,
    bulletOnly,
    hintsFirst,
    includeExamples,
    includeReferences,
    recapStyle,
    rubricCritique,
    followUpCount,
    customInstructions,
  ]);

  const activeDisplayPrompt = editingPrompt ?? (builtPrompt || livePreview);

  // Word and token estimations
  const wordCount = useMemo(() => {
    return activeDisplayPrompt.split(/\s+/).filter(Boolean).length;
  }, [activeDisplayPrompt]);

  const tokenEstimate = useMemo(() => {
    return Math.round(activeDisplayPrompt.length / 3.8);
  }, [activeDisplayPrompt]);

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleRandomize = () => {
    setStudyTopic(randomFrom(SAMPLE_PRESETS));
    setStudyMode(randomFrom(MODES.map(m => m.value)));
    setDifficulty(randomFrom(["easy", "medium", "hard"]));
    setAnswerFormat(randomFrom(["paragraph", "list", "table", "diagram"]));
    setDepthOption(randomFrom(["concise", "standard", "comprehensive"]));
    setFollowUpCount(Math.floor(Math.random() * 4));
    setRecapStyle(randomFrom(["one-line", "summary", "none"]));
    setBulletOnly(Math.random() > 0.4);
    setHintsFirst(Math.random() > 0.4);
    setRubricCritique(Math.random() > 0.3);
    setIncludeExamples(Math.random() > 0.3);
    setIncludeReferences(Math.random() > 0.5);
  };

  const handleBuild = async () => {
    if (!studyTopic.trim()) {
      setBuildError("Please specify a topic or select a preset before compiling.");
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
          topic: studyTopic.trim(),
          difficulty,
          answerFormat,
          sentences: sentenceCount,
          bullets: bulletOnly,
          hints: hintsFirst,
          rubric: rubricCritique,
          includeExamples,
          includeReferences,
          followUpCount,
          recapStyle,
          customInstructions: customInstructions.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to compile prompt via LLM");
      }
      setBuiltPrompt(data.prompt);
    } catch (e: any) {
      setBuildError(e.message || "Something went wrong while compiling prompt.");
    } finally {
      setIsBuildingPrompt(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeDisplayPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleLaunchInStudyAI = () => {
    if (!activeDisplayPrompt.trim()) return;
    try {
      sessionStorage.setItem("gradpath_pending_prompt", activeDisplayPrompt);
      navigator.clipboard.writeText(activeDisplayPrompt);
    } catch {}
    router.push("/");
  };

  const handleSaveFavorite = () => {
    if (!activeDisplayPrompt.trim()) return;
    if (!favorites.includes(activeDisplayPrompt)) {
      setFavorites(f => [activeDisplayPrompt, ...f]);
    }
  };

  return (
    <div className={styles.studioRoot}>
      <div className={styles.studioContainer}>

        {/* ── Top Bar ── */}
        <header className={styles.topBar}>
          <div className={styles.headerLeft}>
            <div className={styles.terminalIconWrapper}>
              <IconTerminal color="#ffffff" size={22} />
            </div>
            <div className={styles.headerTitleGroup}>
              <h1>
                Exam Prompt Studio
                <span className={styles.terminalTag}>
                  <span className={styles.pulseDot} />
                  COMPILER // V2
                </span>
              </h1>
              <p>Engineer precision, rubric-aligned study prompts for academic mastery.</p>
            </div>
          </div>

          <div className={styles.headerRight}>
            <button onClick={handleRandomize} className={styles.randomizeBtn} title="Load randomized topic and configuration">
              <IconDice size={15} /> Randomize Config
            </button>
          </div>
        </header>

        {/* ── Studio Layout: 2 Columns ── */}
        <div className={styles.studioLayout}>

          {/* ── Left Workbench Panel ── */}
          <div className={styles.workbenchPanel}>

            {/* Topic & Scope Card */}
            <div className={styles.panelCard}>
              <div className={styles.sectionHeader}>
                <span className={styles.sectionLabel}>
                  01 // Topic & Academic Scope
                </span>
                <span className={styles.controlRowValue}>REQUIRED</span>
              </div>

              <div className={styles.topicInputWrapper}>
                <input
                  type="text"
                  className={styles.topicInput}
                  value={studyTopic}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setStudyTopic(e.target.value)}
                  placeholder="e.g. Distributed Systems: Paxos, Organic Chemistry: SN1 vs SN2…"
                />
              </div>

              <input
                type="text"
                className={styles.customInstructionsInput}
                value={customInstructions}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setCustomInstructions(e.target.value)}
                placeholder="Optional focus directive (e.g. emphasize time complexity, derive from scratch…)"
              />

              <div className={styles.presetChipsRow}>
                <span className={styles.presetChipLabel}>Quick Presets:</span>
                {SAMPLE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    onClick={() => setStudyTopic(preset)}
                    className={styles.presetChip}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Study Mode Grid */}
            <div className={styles.panelCard}>
              <div className={styles.sectionHeader}>
                <span className={styles.sectionLabel}>
                  02 // Pedagogical Goal & Study Mode
                </span>
                <span className={styles.sectionLabelAccent}>
                  {MODES.find(m => m.value === studyMode)?.label}
                </span>
              </div>

              <div className={styles.modeGrid}>
                {MODES.map((mode) => {
                  const isActive = studyMode === mode.value;
                  return (
                    <button
                      key={mode.value}
                      onClick={() => setStudyMode(mode.value)}
                      className={`${styles.modeCard} ${isActive ? styles.modeCardActive : ""}`}
                    >
                      <div className={styles.modeCardTop}>
                        <span className={styles.modeIcon}>{mode.icon}</span>
                        <span className={styles.modeName}>{mode.label}</span>
                      </div>
                      <span className={styles.modeHint}>{mode.hint}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Segmented Controls Card */}
            <div className={styles.panelCard}>
              <div className={styles.sectionHeader}>
                <span className={styles.sectionLabel}>
                  03 // Precision Tuning
                </span>
                <span className={styles.controlRowValue}>CONTROLS</span>
              </div>

              <div className={styles.controlsGrid}>

                {/* Difficulty */}
                <div className={styles.controlRow}>
                  <div className={styles.controlRowHeader}>
                    <span className={styles.controlRowLabel}>Difficulty Tier</span>
                    <span className={styles.controlRowValue}>{difficulty.toUpperCase()}</span>
                  </div>
                  <div className={styles.segmentedPills}>
                    {(["easy", "medium", "hard"] as Difficulty[]).map((d) => (
                      <button
                        key={d}
                        onClick={() => setDifficulty(d)}
                        className={`${styles.segmentedBtn} ${difficulty === d ? styles.segmentedBtnActive : ""}`}
                      >
                        {d === "easy" ? "Foundation" : d === "medium" ? "University Standard" : "Honours / Advanced"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Answer Format */}
                <div className={styles.controlRow}>
                  <div className={styles.controlRowHeader}>
                    <span className={styles.controlRowLabel}>Response Format</span>
                    <span className={styles.controlRowValue}>{answerFormat.toUpperCase()}</span>
                  </div>
                  <div className={styles.segmentedPills}>
                    {(["paragraph", "list", "table", "diagram"] as AnswerFormat[]).map((fmt) => (
                      <button
                        key={fmt}
                        onClick={() => setAnswerFormat(fmt)}
                        className={`${styles.segmentedBtn} ${answerFormat === fmt ? styles.segmentedBtnActive : ""}`}
                      >
                        {fmt === "paragraph" ? "Prose Paragraph" : fmt === "list" ? "Structured List" : fmt === "table" ? "Comparison Table" : "Concept Diagram"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Response Depth */}
                <div className={styles.controlRow}>
                  <div className={styles.controlRowHeader}>
                    <span className={styles.controlRowLabel}>Response Depth</span>
                    <span className={styles.controlRowValue}>{sentenceCount} SENTENCES</span>
                  </div>
                  <div className={styles.segmentedPills}>
                    {(["concise", "standard", "comprehensive"] as DepthOption[]).map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setDepthOption(opt)}
                        className={`${styles.segmentedBtn} ${depthOption === opt ? styles.segmentedBtnActive : ""}`}
                      >
                        {opt === "concise" ? "Concise (3-4)" : opt === "standard" ? "Standard (5-7)" : "Comprehensive (8-10)"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Follow-up Questions */}
                <div className={styles.controlRow}>
                  <div className={styles.controlRowHeader}>
                    <span className={styles.controlRowLabel}>Follow-up Exam Drill Questions</span>
                    <span className={styles.controlRowValue}>{followUpCount} QUESTIONS</span>
                  </div>
                  <div className={styles.segmentedPills}>
                    {[0, 1, 2, 3].map((count) => (
                      <button
                        key={count}
                        onClick={() => setFollowUpCount(count)}
                        className={`${styles.segmentedBtn} ${followUpCount === count ? styles.segmentedBtnActive : ""}`}
                      >
                        {count === 0 ? "None" : `${count} Question${count > 1 ? "s" : ""}`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Recap Style */}
                <div className={styles.controlRow}>
                  <div className={styles.controlRowHeader}>
                    <span className={styles.controlRowLabel}>Recap & Synthesis</span>
                    <span className={styles.controlRowValue}>{recapStyle.toUpperCase()}</span>
                  </div>
                  <div className={styles.segmentedPills}>
                    {(["one-line", "summary", "none"] as RecapStyle[]).map((r) => (
                      <button
                        key={r}
                        onClick={() => setRecapStyle(r)}
                        className={`${styles.segmentedBtn} ${recapStyle === r ? styles.segmentedBtnActive : ""}`}
                      >
                        {r === "one-line" ? "One-Line Punchline" : r === "summary" ? "Key Takeaways" : "No Recap"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Guardrails / Toggles */}
                <div className={styles.guardrailSection}>
                  <div className={styles.controlRowHeader} style={{ marginBottom: 8 }}>
                    <span className={styles.controlRowLabel}>Pedagogical Guardrails</span>
                    <span className={styles.controlRowValue}>ACTIVE CONSTRAINTS</span>
                  </div>
                  <div className={styles.guardrailChips}>
                    <div
                      onClick={() => setIncludeExamples(v => !v)}
                      className={`${styles.guardrailChip} ${includeExamples ? styles.guardrailChipActive : ""}`}
                    >
                      <span className={styles.guardrailDot} />
                      Worked Examples
                    </div>

                    <div
                      onClick={() => setIncludeReferences(v => !v)}
                      className={`${styles.guardrailChip} ${includeReferences ? styles.guardrailChipActive : ""}`}
                    >
                      <span className={styles.guardrailDot} />
                      Academic References
                    </div>

                    <div
                      onClick={() => setBulletOnly(v => !v)}
                      className={`${styles.guardrailChip} ${bulletOnly ? styles.guardrailChipActive : ""}`}
                    >
                      <span className={styles.guardrailDot} />
                      Bullet-Only Format
                    </div>

                    <div
                      onClick={() => setHintsFirst(v => !v)}
                      className={`${styles.guardrailChip} ${hintsFirst ? styles.guardrailChipActive : ""}`}
                    >
                      <span className={styles.guardrailDot} />
                      Socratic Hints First
                    </div>

                    <div
                      onClick={() => setRubricCritique(v => !v)}
                      className={`${styles.guardrailChip} ${rubricCritique ? styles.guardrailChipActive : ""}`}
                    >
                      <span className={styles.guardrailDot} />
                      Self-Grading Rubric
                    </div>
                  </div>
                </div>

              </div>

              {/* Error banner */}
              {buildError && (
                <div className={styles.errorBanner}>
                  <span>⚠️</span>
                  <span>{buildError}</span>
                </div>
              )}

              {/* Build Button */}
              <div style={{ marginTop: 20 }}>
                <button
                  onClick={handleBuild}
                  disabled={isBuildingPrompt || !studyTopic.trim()}
                  className={styles.buildBtn}
                >
                  {isBuildingPrompt ? (
                    <>
                      <span className={styles.copilotSpinner} />
                      Synthesizing Optimized Prompt…
                    </>
                  ) : (
                    <>
                      <IconTerminal size={17} color="#ffffff" />
                      Build & Optimize Prompt
                    </>
                  )}
                </button>
              </div>
            </div>

          </div>

          {/* ── Right Column: Prompt Console & Studio ── */}
          <div className={styles.consolePanel}>

            <div className={styles.consoleCard}>

              {/* Console Header */}
              <div className={styles.consoleHeader}>
                <div className={styles.consoleTitleWrapper}>
                  <div className={styles.terminalDots}>
                    <span className={`${styles.tDot} ${styles.tDotRed}`} />
                    <span className={`${styles.tDot} ${styles.tDotYellow}`} />
                    <span className={`${styles.tDot} ${styles.tDotGreen}`} />
                  </div>
                  <span className={styles.consoleTitle}>
                    {builtPrompt ? "OPTIMIZED_PROMPT.md" : "LIVE_SPEC_PREVIEW.md"}
                  </span>
                </div>

                <div className={styles.consoleMetrics}>
                  <span className={styles.metricBadge}>~{tokenEstimate} TOKENS</span>
                  <span className={styles.metricBadge}>{wordCount} WORDS</span>
                  <span className={styles.metricBadge}>{difficulty.toUpperCase()}</span>
                </div>
              </div>

              {/* Canvas Body */}
              <div className={styles.canvasBody}>
                {isBuildingPrompt ? (
                  <div className={styles.skeletonContainer}>
                    <div style={{ fontSize: "0.74rem", color: "#38bdf8", fontFamily: "monospace", marginBottom: 6 }}>
                      &gt; Invoking Groq LLM prompt compiler pipeline…
                    </div>
                    <div className={styles.skeletonBar} style={{ width: "92%" }} />
                    <div className={styles.skeletonBar} style={{ width: "78%" }} />
                    <div className={styles.skeletonBar} style={{ width: "85%" }} />
                    <div className={styles.skeletonBar} style={{ width: "65%" }} />
                  </div>
                ) : editingPrompt !== null ? (
                  <textarea
                    value={editingPrompt}
                    onChange={(e) => setEditingPrompt(e.target.value)}
                    className={styles.promptEditTextarea}
                    autoFocus
                  />
                ) : (
                  <>
                    <div className={styles.livePreviewBanner}>
                      <span>
                        {builtPrompt ? "● COMPILED LLM ARTIFACT" : "○ LIVE COMPILED SPEC (CLICK BUILD FOR LLM POLISH)"}
                      </span>
                      <span>FORMAT: {answerFormat.toUpperCase()}</span>
                    </div>
                    <pre className={`${styles.promptTextContent} ${!builtPrompt ? styles.promptTextPreview : ""}`}>
                      {activeDisplayPrompt}
                    </pre>
                  </>
                )}
              </div>

              {/* Action Bar */}
              <div className={styles.consoleActionBar}>
                <div className={styles.actionButtonGroup}>
                  {editingPrompt !== null ? (
                    <>
                      <button
                        onClick={() => { setBuiltPrompt(editingPrompt); setEditingPrompt(null); }}
                        className={`${styles.actionBtn} ${styles.actionBtnSuccess}`}
                      >
                        <IconCheck size={13} /> Save Changes
                      </button>
                      <button
                        onClick={() => setEditingPrompt(null)}
                        className={styles.actionBtn}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => setEditingPrompt(activeDisplayPrompt)}
                        className={styles.actionBtn}
                        title="Tweak prompt text directly"
                      >
                        <IconEdit size={13} /> Edit
                      </button>
                      <button
                        onClick={handleCopy}
                        className={`${styles.actionBtn} ${copied ? styles.actionBtnSuccess : ""}`}
                        title="Copy to clipboard"
                      >
                        {copied ? (
                          <>
                            <IconCheck size={13} /> Copied!
                          </>
                        ) : (
                          <>
                            <IconCopy size={13} /> Copy
                          </>
                        )}
                      </button>
                      <button
                        onClick={handleSaveFavorite}
                        className={styles.actionBtn}
                        title="Save to Library"
                      >
                        <IconStar size={13} /> Star
                      </button>
                    </>
                  )}
                </div>

                <button
                  onClick={handleLaunchInStudyAI}
                  className={styles.launchStudyAiBtn}
                  title="Copy and open directly in GradPath Study AI"
                >
                  Launch in Study AI <IconArrowUpRight size={14} />
                </button>
              </div>

            </div>

            {/* Saved Library Panel */}
            {favorites.length > 0 && (
              <div className={styles.libraryPanel}>
                <div className={styles.libraryHeader}>
                  <span className={styles.libraryTitle}>
                    <IconStar size={13} /> Saved Prompts Library ({favorites.length})
                  </span>
                  <button onClick={() => setFavorites([])} className={styles.clearAllBtn}>
                    Clear Library
                  </button>
                </div>

                <div className={styles.savedList}>
                  {favorites.map((fav, idx) => (
                    <div key={idx} className={styles.savedCard}>
                      <p className={styles.savedPromptSnippet}>{fav}</p>
                      <div className={styles.savedCardActions}>
                        <button
                          onClick={() => {
                            setBuiltPrompt(fav);
                            setEditingPrompt(null);
                          }}
                          className={`${styles.savedActionBtn} ${styles.savedUseBtn}`}
                        >
                          Load in Studio
                        </button>
                        <button
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(fav);
                            } catch {}
                          }}
                          className={styles.savedActionBtn}
                          style={{ background: "rgba(255,255,255,0.05)", color: "#cbd5e1" }}
                        >
                          Copy
                        </button>
                        <button
                          onClick={() => setFavorites(f => f.filter((_, i) => i !== idx))}
                          className={`${styles.savedActionBtn} ${styles.savedDeleteBtn}`}
                        >
                          <IconTrash size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
}