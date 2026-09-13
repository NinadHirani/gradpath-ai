import React, { useState, useEffect } from "react";
import type { CopilotPipelineState } from "@/lib/copilot-types";
import { KnowledgeUniverse3D } from "./components/KnowledgeUniverse3D";
import { Sparkles, Search, Compass, Layers, BookOpen, Clock, ArrowRight } from "lucide-react";
import "./copilot-3d.css";

interface ActiveRoadmapItem {
  subject: string;
  currentUnit: number;
  totalUnits: number;
  updatedAt: string;
}

interface CopilotSearchViewProps {
  pipeline: CopilotPipelineState;
  onSearchSubmit: (query: string) => void;
  onSelectSavedSubject: (subject: string) => void;
}

type DisciplineTab = "all" | "cs" | "math_physics" | "business_econ" | "life_sciences";

interface SubjectCardItem {
  id: string;
  name: string;
  units: number;
  symbol?: string;
  iconType: "text" | "code" | "cpu" | "database" | "network" | "tools" | "brain" | "sigma" | "math" | "chemistry" | "finance" | "dna";
  category: DisciplineTab;
}

const DISCIPLINE_SUBJECTS: Record<DisciplineTab, SubjectCardItem[]> = {
  all: [
    { id: "toc", name: "Theory of Computation", units: 6, symbol: "T", iconType: "text", category: "cs" },
    { id: "dsa", name: "Data Structures & Algorithms", units: 8, iconType: "code", category: "cs" },
    { id: "os", name: "Operating Systems", units: 7, iconType: "cpu", category: "cs" },
    { id: "dbms", name: "Database Management", units: 5, iconType: "database", category: "cs" },
    { id: "cn", name: "Computer Networks", units: 8, iconType: "network", category: "cs" },
    { id: "se", name: "Software Engineering", units: 5, iconType: "tools", category: "cs" },
    { id: "ml", name: "Machine Learning", units: 9, iconType: "brain", category: "cs" },
    { id: "dm", name: "Discrete Mathematics", units: 7, symbol: "∑", iconType: "sigma", category: "math_physics" },
  ],
  cs: [
    { id: "toc", name: "Theory of Computation", units: 6, symbol: "T", iconType: "text", category: "cs" },
    { id: "dsa", name: "Data Structures & Algorithms", units: 8, iconType: "code", category: "cs" },
    { id: "os", name: "Operating Systems", units: 7, iconType: "cpu", category: "cs" },
    { id: "dbms", name: "Database Management", units: 5, iconType: "database", category: "cs" },
    { id: "cn", name: "Computer Networks", units: 8, iconType: "network", category: "cs" },
    { id: "se", name: "Software Engineering", units: 5, iconType: "tools", category: "cs" },
    { id: "ml", name: "Machine Learning", units: 9, iconType: "brain", category: "cs" },
    { id: "dist_sys", name: "Distributed Systems", units: 7, iconType: "network", category: "cs" },
  ],
  math_physics: [
    { id: "linalg", name: "Linear Algebra", units: 6, symbol: "λ", iconType: "text", category: "math_physics" },
    { id: "calc", name: "Multivariable Calculus", units: 7, symbol: "∫", iconType: "text", category: "math_physics" },
    { id: "qm", name: "Quantum Mechanics", units: 8, iconType: "math", category: "math_physics" },
    { id: "thermo", name: "Classical Thermodynamics", units: 6, iconType: "math", category: "math_physics" },
    { id: "dm2", name: "Discrete Mathematics", units: 7, symbol: "∑", iconType: "sigma", category: "math_physics" },
    { id: "em", name: "Electromagnetism", units: 8, iconType: "math", category: "math_physics" },
    { id: "num_analysis", name: "Numerical Methods", units: 5, symbol: "Δ", iconType: "text", category: "math_physics" },
    { id: "prob_stats", name: "Probability & Statistics", units: 6, symbol: "P", iconType: "text", category: "math_physics" },
  ],
  business_econ: [
    { id: "micro_econ", name: "Microeconomic Theory", units: 6, symbol: "μ", iconType: "text", category: "business_econ" },
    { id: "macro_econ", name: "Macroeconomics", units: 7, iconType: "finance", category: "business_econ" },
    { id: "corp_fin", name: "Corporate Finance", units: 6, iconType: "finance", category: "business_econ" },
    { id: "fin_acct", name: "Financial Accounting", units: 5, iconType: "finance", category: "business_econ" },
    { id: "mktg_mgmt", name: "Marketing Management", units: 6, iconType: "tools", category: "business_econ" },
    { id: "op_res", name: "Operations Research", units: 7, iconType: "network", category: "business_econ" },
    { id: "biz_law", name: "Business Law & Ethics", units: 5, symbol: "§", iconType: "text", category: "business_econ" },
    { id: "invest_analysis", name: "Investment Analysis", units: 8, iconType: "finance", category: "business_econ" },
  ],
  life_sciences: [
    { id: "mol_bio", name: "Molecular Biology", units: 8, iconType: "dna", category: "life_sciences" },
    { id: "anatomy", name: "Human Anatomy & Physiology", units: 9, iconType: "brain", category: "life_sciences" },
    { id: "biochem", name: "General Biochemistry", units: 7, iconType: "chemistry", category: "life_sciences" },
    { id: "org_chem", name: "Organic Chemistry", units: 8, iconType: "chemistry", category: "life_sciences" },
    { id: "neuro", name: "Cellular Neuroscience", units: 7, iconType: "brain", category: "life_sciences" },
    { id: "immunology", name: "Immunology", units: 6, iconType: "dna", category: "life_sciences" },
    { id: "genetics", name: "Genetics & Genomics", units: 7, iconType: "dna", category: "life_sciences" },
    { id: "pharm", name: "Foundational Pharmacology", units: 6, iconType: "chemistry", category: "life_sciences" },
  ],
};

function formatRelativeTime(dateStr: string): string {
  try {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours < 1) return "updated just now";
    if (diffHours < 24) return `updated ${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return "updated yesterday";
    return `updated ${diffDays} days ago`;
  } catch {
    return "recently updated";
  }
}

function renderSubjectGlyph(card: SubjectCardItem) {
  if (card.iconType === "text" && card.symbol) {
    return <span className="text-sm font-bold tracking-tight">{card.symbol}</span>;
  }
  if (card.iconType === "sigma") {
    return <span className="text-base font-serif font-bold leading-none">∑</span>;
  }
  if (card.iconType === "code") {
    return (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
      </svg>
    );
  }
  if (card.iconType === "cpu") {
    return (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
      </svg>
    );
  }
  if (card.iconType === "database") {
    return (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
      </svg>
    );
  }
  if (card.iconType === "network") {
    return (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    );
  }
  if (card.iconType === "tools") {
    return (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    );
  }
  if (card.iconType === "brain") {
    return (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
      </svg>
    );
  }
  if (card.iconType === "chemistry" || card.iconType === "dna") {
    return (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
      </svg>
    );
  }
  if (card.iconType === "finance") {
    return (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
      </svg>
    );
  }
  return <span className="text-sm font-bold">{card.name[0]}</span>;
}

export function CopilotSearchView({
  pipeline,
  onSearchSubmit,
  onSelectSavedSubject,
}: CopilotSearchViewProps) {
  const [query, setQuery] = useState("");
  const [inputMode, setInputMode] = useState<"course" | "custom">("course");
  const [customTitle, setCustomTitle] = useState("");
  const [customInstitution, setCustomInstitution] = useState("");
  const [customSyllabus, setCustomSyllabus] = useState("");

  const [activeTab, setActiveTab] = useState<DisciplineTab>("all");
  const [savedSubjects, setSavedSubjects] = useState<ActiveRoadmapItem[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);
  const [showUniverse3D, setShowUniverse3D] = useState(true);

  useEffect(() => {
    async function loadSaved() {
      setLoadingSaved(true);
      try {
        const res = await fetch("/api/copilot/roadmaps");
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.roadmaps)) {
            setSavedSubjects(data.roadmaps);
          }
        }
      } catch (err) {
        console.error("Failed to load saved roadmaps:", err);
      } finally {
        setLoadingSaved(false);
      }
    }
    loadSaved();
  }, []);

  const isSearching = pipeline.step !== "idle" && pipeline.step !== "done" && pipeline.step !== "error";

  const handleStandardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onSearchSubmit(query.trim());
    }
  };

  const handleCustomSyllabusSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim() && !customSyllabus.trim()) return;

    let fullPrompt = customTitle.trim() || "Custom Course Syllabus";
    if (customInstitution.trim()) {
      fullPrompt += ` (${customInstitution.trim()})`;
    }
    if (customSyllabus.trim()) {
      fullPrompt += ` — Curriculum Outline:\n${customSyllabus.trim()}`;
    }

    onSearchSubmit(fullPrompt);
  };

  const handleCardClick = (card: SubjectCardItem) => {
    setQuery(card.name);
    setInputMode("course");
    onSearchSubmit(card.name);
  };

  const handle3DSelect = (subjectName: string) => {
    setQuery(subjectName);
    setInputMode("course");
    onSearchSubmit(subjectName);
  };

  const displayedSubjects = DISCIPLINE_SUBJECTS[activeTab] || DISCIPLINE_SUBJECTS.all;

  return (
    <div className="copilot-search-view-container max-w-5xl mx-auto py-8 px-4 sm:px-6">
      
      {/* ── Interactive 3D Knowledge Universe Hero ── */}
      {showUniverse3D && (
        <KnowledgeUniverse3D onSelectSubject={handle3DSelect} />
      )}

      {/* ── Editorial Header ── */}
      <div className="text-center mb-7">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#8251ee]/10 border border-[#8251ee]/30 rounded-full text-xs font-semibold text-[#a855f7] mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Spatial AI Curriculum Compass</span>
        </div>
        <h1 className="copilot-search-hero-title mb-2 text-3xl sm:text-4xl font-extrabold tracking-tight">
          Academic Copilot
        </h1>
        <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-2xl mx-auto leading-relaxed mb-6">
          Transforms any university syllabus, course curriculum, or exam outline into an interactive week-by-week study path with topic deep dives and 3D progress tracking.
        </p>

        {/* ── 3-Step Milestone Stepper ── */}
        <div className="copilot-stepper-wrap">
          <div className="copilot-stepper-item active">
            <span className="copilot-stepper-num">1</span>
            <span>Search or Click 3D Orb</span>
          </div>
          <div className="copilot-stepper-line" />
          <div className="copilot-stepper-item">
            <span className="copilot-stepper-num">2</span>
            <span>Get 3D / 2D Roadmap</span>
          </div>
          <div className="copilot-stepper-line" />
          <div className="copilot-stepper-item">
            <span className="copilot-stepper-num">3</span>
            <span>Master Topic by Topic</span>
          </div>
        </div>
      </div>

      {/* ── Unified Search & Curriculum Input Card ── */}
      <div className="copilot-search-box-card bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6 shadow-xl mb-10">
        
        {/* Mode Selector Segmented Tabs */}
        <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
          <div className="copilot-segmented-tabs">
            <button
              type="button"
              onClick={() => setInputMode("course")}
              className={`copilot-segmented-btn ${inputMode === "course" ? "active" : ""}`}
            >
              Course Title
            </button>
            <button
              type="button"
              onClick={() => setInputMode("custom")}
              className={`copilot-segmented-btn ${inputMode === "custom" ? "active" : ""}`}
            >
              Paste Syllabus / Outline
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowUniverse3D(!showUniverse3D)}
              className="text-xs text-[#a855f7] hover:underline font-medium flex items-center gap-1 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{showUniverse3D ? "Hide 3D Galaxy" : "Show 3D Galaxy"}</span>
            </button>
            <span className="text-xs text-[var(--text-muted)] font-medium hidden sm:inline">
              Global Curricula • Multi-University
            </span>
          </div>
        </div>

        {/* Mode 1: Single Line Course Search */}
        {inputMode === "course" ? (
          <form onSubmit={handleStandardSubmit} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <div className="copilot-search-icon-pos">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Data Structures & Algorithms, Semester 4"
                disabled={isSearching}
                className="copilot-search-input-glass"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching || !query.trim()}
              className="px-6 py-3.5 bg-[#8251ee] hover:bg-[#7342df] active:scale-[0.99] disabled:opacity-50 text-white font-semibold text-sm rounded-xl transition-all shadow-md flex items-center justify-center min-w-[160px] shrink-0 cursor-pointer"
            >
              {isSearching ? (
                <span className="flex items-center space-x-2">
                  <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Generating...</span>
                </span>
              ) : (
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Roadmap</span>
                </span>
              )}
            </button>
          </form>
        ) : (
          /* Mode 2: Multi-line Custom Syllabus Paste */
          <form onSubmit={handleCustomSyllabusSubmit} className="flex flex-col gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Subject or Course Name (e.g. Advanced Distributed Systems)"
                disabled={isSearching}
                className="w-full px-4 py-2.5 bg-[var(--bg-input)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] text-sm"
              />
              <input
                type="text"
                value={customInstitution}
                onChange={(e) => setCustomInstitution(e.target.value)}
                placeholder="University / College / Board (Optional, e.g. MIT, GTU, Oxford)"
                disabled={isSearching}
                className="w-full px-4 py-2.5 bg-[var(--bg-input)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] text-sm"
              />
            </div>

            <textarea
              rows={5}
              value={customSyllabus}
              onChange={(e) => setCustomSyllabus(e.target.value)}
              placeholder="Paste your course outline, unit modules, or syllabus text here:&#10;Unit 1: Foundations of Concurrency&#10;Unit 2: Consensus Protocols (Paxos, Raft)&#10;Unit 3: Fault Tolerance & Replication..."
              disabled={isSearching}
              className="w-full p-4 bg-[var(--bg-input)] border border-[var(--border-default)] rounded-xl text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] font-mono text-xs leading-relaxed transition-all resize-y"
            />

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
              <span className="text-xs text-[var(--text-muted)]">
                The engine will parse your units into a weekly milestone sequence.
              </span>
              <button
                type="submit"
                disabled={isSearching || (!customTitle.trim() && !customSyllabus.trim())}
                className="px-6 py-3 bg-[#8251ee] hover:bg-[#7342df] active:scale-[0.99] disabled:opacity-50 text-white font-medium text-sm rounded-xl transition-all shadow-md flex items-center justify-center min-w-[160px] w-full sm:w-auto"
              >
                {isSearching ? (
                  <span className="flex items-center space-x-2">
                    <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Parsing Syllabus...</span>
                  </span>
                ) : (
                  <span>Generate from Syllabus</span>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Multi-phase Generation Pipeline Feedback */}
        {isSearching && (
          <div className="mt-5 p-4 bg-[var(--bg-tertiary)] rounded-xl border border-[var(--border-subtle)]">
            <div className="flex items-center space-x-3 mb-2.5">
              <div className="w-2.5 h-2.5 rounded-full bg-[#8251ee] animate-ping" />
              <span className="text-xs font-semibold text-[#8251ee]">
                {pipeline.step === "searching" && "Analyzing curriculum standards & syllabus topics..."}
                {pipeline.step === "parsing" && "Synthesizing prerequisite hierarchy and unit breakdowns..."}
                {pipeline.step === "roadmap" && "Constructing week-by-week milestone schedule & difficulty curve..."}
              </span>
            </div>
            <div className="w-full bg-[var(--bg-elevated)] rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[#8251ee] h-full transition-all duration-700 ease-out"
                style={{
                  width:
                    pipeline.step === "searching"
                      ? "35%"
                      : pipeline.step === "parsing"
                      ? "70%"
                      : "92%",
                }}
              />
            </div>
          </div>
        )}

        {pipeline.step === "error" && (
          <div className="mt-4 p-3 bg-[var(--accent-red-dim)] border border-[var(--accent-red)] rounded-xl text-[var(--accent-red)] text-xs">
            {pipeline.error || "Failed to generate roadmap. Please verify your query or try again."}
          </div>
        )}
      </div>

      {/* ── Section: "Or pick a subject you're studying" ── */}
      <div className="mb-12">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
          <h2 className="text-sm font-semibold text-[var(--text-secondary)] tracking-tight">
            Or pick a subject you&apos;re studying
          </h2>

          {/* Discipline Category Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full text-xs">
            {[
              { id: "all", label: "All" },
              { id: "cs", label: "CS & Tech" },
              { id: "math_physics", label: "Math & Physics" },
              { id: "business_econ", label: "Business & Econ" },
              { id: "life_sciences", label: "Life Sciences" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as DisciplineTab)}
                className={`px-3 py-1 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* 8 Subject Cards Grid (2 rows of 4) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {displayedSubjects.map((item) => (
            <button
              key={item.id}
              onClick={() => handleCardClick(item)}
              disabled={isSearching}
              className="copilot-subject-card copilot-3d-card-interactive bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl p-3.5 text-left flex flex-col justify-between min-h-[92px] group cursor-pointer"
            >
              <div className="flex items-center justify-between w-full mb-2">
                <div className="copilot-subject-badge-icon">
                  {renderSubjectGlyph(item)}
                </div>
                <span className="copilot-unit-pill">
                  {item.units} units
                </span>
              </div>
              <div className="font-semibold text-xs sm:text-sm text-[var(--text-primary)] group-hover:text-[#a855f7] transition-colors line-clamp-1">
                {item.name}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* ── Section: "Continue where you left off" ── */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-[var(--text-secondary)] tracking-tight">
            Continue where you left off
          </h2>
          {savedSubjects.length > 0 && (
            <span className="text-xs text-[var(--text-muted)]">
              {savedSubjects.length} active {savedSubjects.length === 1 ? "course" : "courses"}
            </span>
          )}
        </div>

        {savedSubjects.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {savedSubjects.map((item) => {
              const pct = item.totalUnits > 0 ? Math.min(100, Math.round((item.currentUnit / item.totalUnits) * 100)) : 0;
              const radius = 16;
              const circumference = 2 * Math.PI * radius;
              const strokeDashoffset = circumference - (pct / 100) * circumference;

              return (
                <button
                  key={item.subject}
                  onClick={() => onSelectSavedSubject(item.subject)}
                  className="copilot-continue-card copilot-3d-card-interactive p-4 bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl text-left flex items-center justify-between group cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {/* SVG Radial Meter */}
                    <div className="relative w-10 h-10 shrink-0 flex items-center justify-center">
                      <svg className="w-10 h-10 -rotate-90" viewBox="0 0 40 40">
                        <circle
                          cx="20"
                          cy="20"
                          r={radius}
                          stroke="currentColor"
                          strokeWidth="3.5"
                          fill="transparent"
                          className="text-[var(--bg-tertiary)]"
                        />
                        <circle
                          cx="20"
                          cy="20"
                          r={radius}
                          stroke="#f59e0b"
                          strokeWidth="3.5"
                          strokeDasharray={circumference}
                          strokeDashoffset={strokeDashoffset}
                          strokeLinecap="round"
                          fill="transparent"
                          className="transition-all duration-500 ease-out"
                        />
                      </svg>
                      <span className="absolute text-[10px] font-bold text-[var(--text-primary)]">
                        {pct}%
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[var(--text-primary)] group-hover:text-[#8251ee] transition-colors truncate">
                        {item.subject}
                      </div>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5 truncate">
                        Unit {item.currentUnit} of {item.totalUnits}, {formatRelativeTime(item.updatedAt)}
                      </div>
                    </div>
                  </div>

                  <span className="text-[var(--text-muted)] group-hover:text-[#8251ee] group-hover:translate-x-0.5 transition-all text-sm shrink-0 ml-2">
                    →
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          /* Empty / Teaser State for First-Time Students */
          <div className="p-6 bg-[var(--bg-secondary)] border border-dashed border-[var(--border-subtle)] rounded-xl text-center">
            <div className="w-9 h-9 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-muted)] flex items-center justify-center mx-auto mb-2 text-sm">
              🧭
            </div>
            <div className="text-xs font-semibold text-[var(--text-primary)] mb-1">
              No active courses in progress yet
            </div>
            <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
              Select any foundational course above or type a subject to generate your personalized unit roadmap and topic tracker.
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
