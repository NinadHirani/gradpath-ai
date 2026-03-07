"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const DEFAULT_SUBJECTS = ["DBMS", "Operating Systems", "Computer Networks", "Data Structures"];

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
      router.push("/");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to complete onboarding");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="max-w-2xl mx-auto px-6 py-12">
      <h1 className="text-2xl font-bold mb-2">Quick setup</h1>
      <p className="text-sm text-muted-foreground mb-8">
        This helps your study buddy personalize answers from session one.
      </p>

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
            <div className="flex gap-3">
              <button className="px-3 py-2 border rounded-md" onClick={() => setStep(1)}>
                Back
              </button>
              <button className="btn-premium" disabled={!canNextStep2} onClick={() => setStep(3)}>
                Continue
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
              <button className="btn-premium" onClick={submit} disabled={saving}>
                {saving ? "Finishing..." : "Finish setup"}
              </button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
