"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, CalendarDays, Check, ChevronRight, Plus, User, X } from "lucide-react";
import { RoadmapPreviewModal } from "./RoadmapPreviewModal";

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
  1: "w-1/3",
  2: "w-2/3",
  3: "w-full",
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

  const addSubject = (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    if (subjects.includes(clean)) return;
    setSubjects((prev) => [...prev, clean]);
    setSubjectInput("");
  };

  const removeSubject = (value: string) => {
    setSubjects((prev) => prev.filter((s) => s !== value));
  };

  const canNextStep1 = name.trim().length > 0 && university.trim().length > 0;
  const canNextStep2 = subjects.length > 0;

  const submit = async () => {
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
        }),
      });
      const data = await response.json();
      if (!response.ok || !data?.success) {
        throw new Error(data?.error || "Failed to complete onboarding");
      }

      window.localStorage.setItem("onboarding_done", "true");
      window.localStorage.removeItem("onboarding_deferred");
      // Clear onboarding_deferred cookie
      document.cookie = "onboarding_deferred=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
      router.push("/");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to complete onboarding");
    } finally {
      setSaving(false);
    }
  };

  const handleRoadmapConfirm = async () => {
    await submit();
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
            Student profile
          </p>
          <h1 className="mb-2 text-3xl font-bold text-[var(--text-primary)]">Quick setup</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            This helps your study buddy personalize answers from session one.
          </p>
        </div>

        <div className="mb-6 grid gap-2 sm:grid-cols-3">
          {[
            { id: 1, label: "About You", icon: User },
            { id: 2, label: "Subjects", icon: BookOpen },
            { id: 3, label: "Exam Date", icon: CalendarDays },
          ].map((item) => {
            const Icon = item.icon;
            const isDone = step > item.id;
            const isActive = step === item.id;

            return (
              <div
                key={item.id}
                className={`flex items-center gap-3 rounded-[10px] border px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? "border-[var(--accent-blue)] bg-[rgba(16,163,249,0.12)] text-[var(--text-primary)]"
                    : isDone
                      ? "border-[rgba(34,197,94,0.35)] bg-[rgba(34,197,94,0.12)] text-[var(--text-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]"
                }`}
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] bg-[var(--bg-tertiary)]">
                  {isDone ? <Check size={16} /> : <Icon size={16} />}
                </span>
                {item.label}
              </div>
            );
          })}
        </div>

        <div className="mb-8 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-tertiary)]">
          <div
            className={`h-full bg-[var(--accent-blue)] transition-all duration-300 ${progressWidthClass[step]}`}
          />
        </div>

        <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 shadow-[var(--shadow-md)]">
          {step === 1 && (
            <section className="space-y-5">
              <h2 className="text-xl font-semibold">About you</h2>
              <div>
              <label className="mb-2 block text-sm text-[var(--text-secondary)]">Name</label>
              <input
                className={inputClass}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm text-[var(--text-secondary)]">University</label>
              <input
                className={inputClass}
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="e.g. Mumbai University"
              />
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                className="btn-premium disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!canNextStep1}
                onClick={() => setStep(2)}
              >
                Continue
                <ChevronRight size={16} />
              </button>
              <button
                className={secondaryButtonClass}
                onClick={handleSkip}
              >
                Skip for now
              </button>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="space-y-5">
            <h2 className="text-xl font-semibold">Subjects this semester</h2>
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
                placeholder="Add a subject"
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
            <div className="flex gap-2 flex-wrap">
              {subjects.map((subject) => (
                <button
                  key={subject}
                  className="inline-flex items-center gap-2 rounded-full bg-[rgba(16,163,249,0.15)] px-3 py-1 text-sm text-[var(--accent-blue)] transition hover:bg-[rgba(16,163,249,0.22)]"
                  onClick={() => removeSubject(subject)}
                >
                  {subject}
                  <X size={14} />
                </button>
              ))}
            </div>

            {subjects.length > 0 && (
              <div className="space-y-4 rounded-[10px] border border-[rgba(16,163,249,0.28)] bg-[rgba(16,163,249,0.09)] p-4">
                <p className="text-sm font-medium text-[var(--text-primary)]">Quick check on your background</p>
                {subjects.map((subject) => {
                  const followUp = SUBJECT_FOLLOW_UPS[subject];
                  if (!followUp) return null;

                  return (
                    <div key={subject} className="space-y-2">
                      <label className="block text-sm font-medium text-[var(--text-secondary)]">
                        {followUp.question}
                      </label>
                      <div className="flex gap-2 flex-wrap">
                        {followUp.options.map((option) => (
                          <button
                            key={option}
                            type="button"
                            className={`px-3 py-1 rounded-md text-sm transition-all ${
                              subjectConfidence[subject] === option
                                ? "bg-[var(--accent-blue)] text-white"
                                : "border border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--accent-blue)] hover:text-[var(--text-primary)]"
                            }`}
                            onClick={() =>
                              setSubjectConfidence((prev) => ({ ...prev, [subject]: option }))
                            }
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex gap-3">
              <button className={secondaryButtonClass} onClick={() => setStep(1)}>
                Back
              </button>
              <button className="btn-premium disabled:cursor-not-allowed disabled:opacity-50" disabled={!canNextStep2} onClick={() => setStep(3)}>
                Continue
                <ChevronRight size={16} />
              </button>
              <button
                className={secondaryButtonClass}
                onClick={handleSkip}
              >
                Skip
              </button>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="space-y-5">
            <h2 className="text-xl font-semibold">Next exam date</h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Optional, but useful for pacing your roadmap.
            </p>
            <input
              type="date"
              className={inputClass}
              value={nextExamDate}
              onChange={(e) => setNextExamDate(e.target.value)}
            />
            {error && <p className="text-sm text-[var(--accent-red)]">{error}</p>}
            <div className="flex gap-3">
              <button className={secondaryButtonClass} onClick={() => setStep(2)} disabled={saving}>
                Back
              </button>
              <button className="btn-premium disabled:cursor-not-allowed disabled:opacity-50" onClick={() => setShowRoadmapModal(true)} disabled={saving}>
                {saving ? "Finishing..." : "Preview roadmap"}
              </button>
              <button
                className={secondaryButtonClass}
                onClick={handleSkip}
                disabled={saving}
              >
                Skip
              </button>
            </div>
          </section>
        )}

        <RoadmapPreviewModal
          isOpen={showRoadmapModal}
          subjects={subjects}
          examDate={nextExamDate}
          onClose={() => setShowRoadmapModal(false)}
          onConfirm={handleRoadmapConfirm}
        />
        </div>
      </div>
    </main>
  );
}
