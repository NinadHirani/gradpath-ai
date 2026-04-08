"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RoadmapPreviewModal } from "./RoadmapPreviewModal";
import type { RoadmapUnit } from "@/lib/roadmap-preview";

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
  const [learningPreference, setLearningPreference] = useState<string>("");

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
    window.localStorage.setItem("onboarding_data", JSON.stringify({
      name,
      subjects,
      nextExamDate,
    }));
    router.push("/");
  };

  return (
    <main className="max-w-2xl mx-auto px-6 py-12">
      <h1 className="text-2xl font-bold mb-2">Quick setup</h1>
      <p className="text-sm text-muted-foreground mb-8">
        This helps your study buddy personalize answers from session one.
      </p>

      {/* Progress Indicators */}
      <div className="mb-8 flex gap-2 items-center">
        {/* Step 1 Badge */}
        <div className={`px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2 ${
          step > 1 ? 'bg-green-100 text-green-800' : step === 1 ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-600'
        }`}>
          <span>{step > 1 ? '✓' : '👤'}</span>
          About You
        </div>

        {/* Arrow */}
        <span className="text-slate-400">→</span>

        {/* Step 2 Badge */}
        <div className={`px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2 ${
          step > 2 ? 'bg-green-100 text-green-800' : step === 2 ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-600'
        }`}>
          <span>{step > 2 ? '✓' : '📚'}</span>
          Subjects
        </div>

        {/* Arrow */}
        <span className="text-slate-400">→</span>

        {/* Step 3 Badge */}
        <div className={`px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2 ${
          step === 3 ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-600'
        }`}>
          <span>📅</span>
          Exam Date
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-8 w-full bg-slate-200 rounded-full h-2 overflow-hidden">
        <div
          className="bg-blue-600 h-full transition-all duration-300"
          style={{ width: `${(step / 3) * 100}%` }}
        ></div>
      </div>

      <div className="space-y-6">
        {step === 1 && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold">Step 1: About you</h2>
            <div>
              <label className="block text-sm mb-1">Name</label>
              <input
                className="w-full border rounded-md px-3 py-2 bg-transparent"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </div>
            <div>
              <label className="block text-sm mb-1">University</label>
              <input
                className="w-full border rounded-md px-3 py-2 bg-transparent"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="e.g. GTU"
              />
            </div>
            <button
              className="btn-premium"
              disabled={!canNextStep1}
              onClick={() => setStep(2)}
            >
              Continue
            </button>
            {step === 1 && (
              <button
                className="px-4 py-2 border border-slate-300 text-slate-700 rounded-md hover:bg-slate-50"
                onClick={handleSkip}
              >
                Skip for now
              </button>
            )}
          </section>
        )}

        {step === 2 && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold">Step 2: Subjects this semester</h2>
            <div className="flex gap-2 flex-wrap">
              {DEFAULT_SUBJECTS.map((subject) => (
                <button
                  key={subject}
                  type="button"
                  className="px-3 py-1 border rounded-full text-sm"
                  onClick={() => addSubject(subject)}
                >
                  + {subject}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                className="flex-1 border rounded-md px-3 py-2 bg-transparent"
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
              <button className="px-3 py-2 border rounded-md" onClick={() => addSubject(subjectInput)}>
                Add
              </button>
            </div>
            <div className="flex gap-2 flex-wrap">
              {subjects.map((subject) => (
                <button
                  key={subject}
                  className="px-3 py-1 rounded-full text-sm bg-blue-50 text-blue-700"
                  onClick={() => removeSubject(subject)}
                >
                  {subject} x
                </button>
              ))}
            </div>

            {/* Adaptive Follow-up Questions */}
            {subjects.length > 0 && (
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200 space-y-4">
                <p className="text-sm font-medium text-blue-900">⚡ Quick check on your background:</p>
                {subjects.map((subject) => {
                  const followUp = SUBJECT_FOLLOW_UPS[subject];
                  if (!followUp) return null;

                  return (
                    <div key={subject} className="space-y-2">
                      <label className="block text-sm font-medium">{followUp.question}</label>
                      <div className="flex gap-2 flex-wrap">
                        {followUp.options.map((option) => (
                          <button
                            key={option}
                            type="button"
                            className={`px-3 py-1 rounded-md text-sm transition-all ${
                              subjectConfidence[subject] === option
                                ? "bg-blue-600 text-white"
                                : "bg-white border border-slate-300 hover:border-blue-400 hover:bg-blue-50"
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
              <button className="px-3 py-2 border rounded-md" onClick={() => setStep(1)}>
                Back
              </button>
              <button className="btn-premium" disabled={!canNextStep2} onClick={() => setStep(3)}>
                Continue
              </button>
              <button
                className="px-3 py-2 border border-slate-300 text-slate-700 rounded-md hover:bg-slate-50"
                onClick={handleSkip}
              >
                Skip
              </button>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold">Step 3: Next exam date (optional)</h2>
            <input
              type="date"
              className="border rounded-md px-3 py-2 bg-transparent"
              value={nextExamDate}
              onChange={(e) => setNextExamDate(e.target.value)}
            />
            {error && <p className="text-sm text-red-500">{error}</p>}
            <div className="flex gap-3">
              <button className="px-3 py-2 border rounded-md" onClick={() => setStep(2)} disabled={saving}>
                Back
              </button>
              <button className="btn-premium" onClick={() => setShowRoadmapModal(true)} disabled={saving}>
                {saving ? "Finishing..." : "Preview roadmap"}
              </button>
              <button
                className="px-3 py-2 border border-slate-300 text-slate-700 rounded-md hover:bg-slate-50 disabled:opacity-50"
                onClick={handleSkip}
                disabled={saving}
              >
                Skip
              </button>
            </div>
          </section>
        )}

        {/* Roadmap Preview Modal */}
        <RoadmapPreviewModal
          isOpen={showRoadmapModal}
          subjects={subjects}
          examDate={nextExamDate}
          onClose={() => setShowRoadmapModal(false)}
          onConfirm={handleRoadmapConfirm}
        />
      </div>
    </main>
  );
}
