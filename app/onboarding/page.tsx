"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, CalendarDays, Check, ChevronRight, Plus, User, X, Target, Upload, Zap, Loader2 } from "lucide-react";
import { RoadmapPreviewModal } from "./RoadmapPreviewModal";
import FileUpload from "../components/FileUpload";
import { UploadedDocument } from "@/lib/types";

const DEFAULT_SUBJECTS = ["DBMS", "Operating Systems", "Computer Networks", "Data Structures"];

// Subject-specific follow-up questions
const SUBJECT_FOLLOW_UPS: Record<string, { question: string; options: string[] }> = {
  "DBMS": {
    question: "How comfortable are you with DBMS concepts?",
    options: ["Beginner (0-1 years)", "Intermediate (1-2 years)", "Advanced (2+ years)"]
  },
  "Operating Systems": {
    question: "Experience with OS concepts?",
    options: ["Just learning", "Some experience", "Well-versed"]
  },
  "Computer Networks": {
    question: "Networking knowledge level?",
    options: ["Beginner", "Intermediate", "Advanced"]
  },
  "Data Structures": {
    question: "Data structures familiarity?",
    options: ["Just started", "Moderate", "Very comfortable"]
  },
};

const inputClass =
  "w-full rounded-[6px] border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-[var(--text-primary)] outline-none transition focus:border-[var(--accent-blue)] focus:shadow-[0_0_0_3px_rgba(16,163,249,0.12)]";

const secondaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-[6px] border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-default)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-50";

const progressWidthClass: Record<number, string> = {
  1: "w-1/5",
  2: "w-2/5",
  3: "w-3/5",
  4: "w-4/5",
  5: "w-full",
};

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [university, setUniversity] = useState("");
  const [subjectInput, setSubjectInput] = useState("");
  const [subjects, setSubjects] = useState<string[]>([]);
  const [nextExamDate, setNextExamDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subjectConfidence, setSubjectConfidence] = useState<Record<string, string>>({});
  const [showRoadmapModal, setShowRoadmapModal] = useState(false);
  const [showToRecruiters, setShowToRecruiters] = useState(false);

  // New Goal-Based state
  const [examName, setExamName] = useState("");
  const [targetGrade, setTargetGrade] = useState("A");
  const [dailyStudyHours, setDailyStudyHours] = useState(2);
  const [uploadedDocs, setUploadedDocs] = useState<UploadedDocument[]>([]);
  const [generationStep, setGenerationStep] = useState("Initializing...");
  const [generationProgress, setGenerationProgress] = useState(0);

  const addSubject = (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    if (subjects.includes(clean)) return;
    setSubjects((prev) => [...prev, clean]);
    setSubjectInput("");
    if (!examName) setExamName(clean + " Exam");
  };

  const removeSubject = (value: string) => {
    setSubjects((prev) => prev.filter((s) => s !== value));
  };

  const canNextStep1 = name.trim().length > 0 && university.trim().length > 0;
  const canNextStep2 = subjects.length > 0;
  const canNextStep3 = examName.trim().length > 0 && nextExamDate.length > 0;

  const completeOnboarding = async () => {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/onboarding/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          university: university.trim(),
          subjects,
          nextExamDate,
          showToRecruiters,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data?.success) {
        throw new Error(data?.error || "Failed to save profile");
      }
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save profile");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const startGeneration = async () => {
    const success = await completeOnboarding();
    if (success) {
      setStep(5);
      generateStudyPlan();
    }
  };

  const generateStudyPlan = async () => {
    try {
      const response = await fetch("/api/study/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examName,
          examDate: nextExamDate,
          targetGrade,
          dailyStudyHours,
          confidence: subjects.length > 0 ? (subjectConfidence[subjects[0]] || 'medium') : 'medium',
          documentIds: uploadedDocs.filter(d => d.status === 'ready').map(d => d.id)
        }),
      });

      if (!response.ok) throw new Error("Failed to start generation");

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader!.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split("\n");

        for (const line of lines) {
          if (line.trim().startsWith("data: ")) {
            try {
              const data = JSON.parse(line.trim().substring(6));
              if (data.step) setGenerationStep(data.step);
              if (data.progress) setGenerationProgress(data.progress);
              if (data.planId) {
                // Success! Redirect
                window.localStorage.setItem("onboarding_done", "true");
                window.localStorage.removeItem("onboarding_deferred");
                document.cookie = "onboarding_deferred=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
                router.push(`/study-path/${data.planId}`);
                return;
              }
              if (data.error) throw new Error(data.error);
            } catch (e) {
              console.warn("Failed to parse SSE line:", line);
            }
          }
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed");
      setStep(4);
    }
  };

  const handleSkip = () => {
    // Save partial data
    window.localStorage.setItem("onboarding_deferred", "true");
    window.localStorage.setItem("onboarding_step", String(step));
    window.localStorage.setItem(
      "onboarding_data",
      JSON.stringify({
        name,
        university,
        subjects,
        nextExamDate,
        subjectConfidence,
      })
    );
    // Set onboarding_deferred cookie for middleware
    document.cookie = "onboarding_deferred=true; path=/; max-age=31536000; SameSite=Lax";
    router.push("/");
  };

  return (
    <main className="container-premium section-spacing">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.08em] text-[var(--accent-blue)]">
            AI Academic Strategist
          </p>
          <h1 className="mb-2 text-3xl font-bold text-[var(--text-primary)]">Personalize your path</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Get a day-by-day study roadmap built around your goals and materials.
          </p>
        </div>

        <div className="mb-6 grid grid-cols-5 gap-2">
          {[
            { id: 1, label: "Profile", icon: User },
            { id: 2, label: "Subjects", icon: BookOpen },
            { id: 3, label: "Goal", icon: Target },
            { id: 4, label: "Materials", icon: Upload },
            { id: 5, label: "Analysis", icon: Zap },
          ].map((item) => {
            const Icon = item.icon;
            const isDone = step > item.id;
            const isActive = step === item.id;

            return (
              <div
                key={item.id}
                className={`flex flex-col items-center gap-2 transition ${
                  isActive || isDone ? "text-[var(--text-primary)]" : "text-[var(--text-secondary)]"
                }`}
              >
                <span className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-all ${
                  isActive
                    ? "border-[var(--accent-blue)] bg-[rgba(16,163,249,0.12)] text-[var(--accent-blue)] shadow-[0_0_0_4px_rgba(16,163,249,0.1)]"
                    : isDone
                      ? "border-[rgba(34,197,94,0.35)] bg-[rgba(34,197,94,0.12)] text-[var(--accent-green)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-secondary)]"
                }`}>
                  {isDone ? <Check size={18} /> : <Icon size={18} />}
                </span>
                <span className="hidden text-[10px] font-bold uppercase tracking-wider sm:block">{item.label}</span>
              </div>
            );
          })}
        </div>

        <div className="mb-8 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-tertiary)]">
          <div
            className={`h-full bg-[var(--accent-blue)] transition-all duration-500 ease-out ${progressWidthClass[step]}`}
          />
        </div>

        <div className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-8 shadow-[var(--shadow-md)]">
          {step === 1 && (
            <section className="space-y-6">
              <h2 className="text-2xl font-bold">First, who are you?</h2>
              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--text-secondary)]">Full Name</label>
                  <input
                    className={inputClass}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--text-secondary)]">University / College</label>
                  <input
                    className={inputClass}
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    placeholder="e.g. Mumbai University"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-4 pt-4">
                <button
                  className="btn-premium px-8"
                  disabled={!canNextStep1}
                  onClick={() => setStep(2)}
                >
                  Continue
                  <ChevronRight size={18} />
                </button>
                <button className={secondaryButtonClass} onClick={handleSkip}>
                  Skip for now
                </button>
              </div>
            </section>
          )}

          {step === 2 && (
            <section className="space-y-6">
              <h2 className="text-2xl font-bold">What are you studying?</h2>
              <div className="flex gap-2 flex-wrap">
                {DEFAULT_SUBJECTS.map((subject) => (
                  <button
                    key={subject}
                    type="button"
                    className={secondaryButtonClass}
                    onClick={() => addSubject(subject)}
                  >
                    <Plus size={14} />
                    {subject}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  className={inputClass}
                  value={subjectInput}
                  onChange={(e) => setSubjectInput(e.target.value)}
                  placeholder="Add a subject..."
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSubject(subjectInput);
                    }
                  }}
                />
                <button className={secondaryButtonClass} onClick={() => addSubject(subjectInput)}>
                  Add
                </button>
              </div>
              <div className="flex gap-2 flex-wrap min-h-[40px]">
                {subjects.map((subject) => (
                  <button
                    key={subject}
                    className="inline-flex items-center gap-2 rounded-full bg-[rgba(16,163,249,0.15)] px-4 py-1.5 text-sm font-medium text-[var(--accent-blue)] transition hover:bg-[rgba(16,163,249,0.22)]"
                    onClick={() => removeSubject(subject)}
                  >
                    {subject}
                    <X size={14} />
                  </button>
                ))}
              </div>

              <div className="flex gap-4 pt-4">
                <button className={secondaryButtonClass} onClick={() => setStep(1)}>
                  Back
                </button>
                <button className="btn-premium px-8" disabled={!canNextStep2} onClick={() => setStep(3)}>
                  Continue
                  <ChevronRight size={18} />
                </button>
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="space-y-6">
              <h2 className="text-2xl font-bold">Set your goal</h2>
              <div className="space-y-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--text-secondary)]">Exam Name</label>
                  <input
                    className={inputClass}
                    value={examName}
                    onChange={(e) => setExamName(e.target.value)}
                    placeholder="e.g. DBMS Finals"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[var(--text-secondary)]">Exam Date</label>
                    <input
                      type="date"
                      className={inputClass}
                      value={nextExamDate}
                      onChange={(e) => setNextExamDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[var(--text-secondary)]">Target Grade</label>
                    <select
                      className={inputClass}
                      value={targetGrade}
                      onChange={(e) => setTargetGrade(e.target.value)}
                    >
                      <option value="A+">A+ (Distinction)</option>
                      <option value="A">A (Excellent)</option>
                      <option value="B">B (Good)</option>
                      <option value="C">C (Pass)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="mb-2 flex justify-between text-sm font-medium text-[var(--text-secondary)]">
                    <span>Daily Study Hours</span>
                    <span className="text-[var(--accent-blue)] font-bold">{dailyStudyHours}h / day</span>
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="8"
                    step="1"
                    className="w-full accent-[var(--accent-blue)]"
                    value={dailyStudyHours}
                    onChange={(e) => setDailyStudyHours(parseInt(e.target.value))}
                  />
                  <div className="flex justify-between text-[10px] text-[var(--text-tertiary)] uppercase font-bold pt-1">
                    <span>Light</span>
                    <span>Intense</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <input
                    type="checkbox"
                    id="show-to-recruiters"
                    className="h-4 w-4 rounded border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--accent-blue)] accent-[var(--accent-blue)] transition focus:ring-2 focus:ring-[var(--accent-blue)]"
                    checked={showToRecruiters}
                    onChange={(e) => setShowToRecruiters(e.target.checked)}
                  />
                  <label htmlFor="show-to-recruiters" className="text-sm font-medium text-[var(--text-secondary)] cursor-pointer select-none">
                    Allow recruiters to view my student profile for job opportunities
                  </label>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button className={secondaryButtonClass} onClick={() => setStep(2)}>
                  Back
                </button>
                <button className="btn-premium px-8" disabled={!canNextStep3} onClick={() => setStep(4)}>
                  Continue
                  <ChevronRight size={18} />
                </button>
              </div>
            </section>
          )}

          {step === 4 && (
            <section className="space-y-6">
              <div className="flex justify-between items-start">
                <h2 className="text-2xl font-bold">Add study materials</h2>
                <button
                  className="text-xs font-bold uppercase tracking-wider text-[var(--accent-blue)] hover:underline"
                  onClick={startGeneration}
                >
                  Continue without
                </button>
              </div>
              <p className="text-sm text-[var(--text-secondary)]">
                Upload your syllabus, notes, or textbooks. The AI will build your plan directly from these documents.
              </p>
              
              <FileUpload onDocumentsChange={(docs) => setUploadedDocs(docs)} />

              {error && <p className="text-sm font-medium text-[var(--accent-red)]">⚠️ {error}</p>}

              <div className="flex gap-4 pt-4">
                <button className={secondaryButtonClass} onClick={() => setStep(3)}>
                  Back
                </button>
                <button 
                  className="btn-premium px-10" 
                  onClick={startGeneration}
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <Loader2 className="animate-spin" size={18} />
                      Initializing...
                    </>
                  ) : (
                    "Build my study path"
                  )}
                </button>
              </div>
            </section>
          )}

          {step === 5 && (
            <section className="flex flex-col items-center justify-center py-12 text-center space-y-8">
              <div className="relative">
                <div className="absolute inset-0 animate-ping rounded-full bg-[var(--accent-blue)] opacity-20"></div>
                <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-[rgba(16,163,249,0.1)] text-[var(--accent-blue)] shadow-[0_0_0_8px_rgba(16,163,249,0.05)]">
                  <Zap size={40} className="animate-pulse" />
                </div>
              </div>
              
              <div className="space-y-3">
                <h2 className="text-2xl font-bold">Creating your study path</h2>
                <p className="text-[var(--text-secondary)]">{generationStep}</p>
              </div>

              <div className="w-full max-w-sm space-y-2">
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-tertiary)]">
                  <div 
                    className="h-full bg-[var(--accent-blue)] transition-all duration-500 ease-out" 
                    style={{ width: `${generationProgress}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-[var(--text-tertiary)]">
                  <span>Analyzing</span>
                  <span>{generationProgress}%</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 w-full pt-4">
                {[
                  { label: "Extraction", done: generationProgress > 20 },
                  { label: "Difficulty", done: generationProgress > 40 },
                  { label: "Knowledge Gaps", done: generationProgress > 60 },
                  { label: "Timeline", done: generationProgress > 80 },
                ].map((item, i) => (
                  <div key={i} className={`flex items-center gap-2 rounded-lg border p-3 text-left transition ${
                    item.done ? "border-[rgba(34,197,94,0.3)] bg-[rgba(34,197,94,0.05)] text-[var(--accent-green)]" : "border-[var(--border-subtle)] bg-[var(--bg-tertiary)] opacity-50"
                  }`}>
                    <div className={`h-5 w-5 rounded-full flex items-center justify-center ${item.done ? "bg-[var(--accent-green)] text-white" : "bg-[var(--border-default)]"}`}>
                      {item.done ? <Check size={12} /> : <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </div>
                    <span className="text-xs font-bold uppercase tracking-tight">{item.label}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}

