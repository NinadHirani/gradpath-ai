"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { toast } from "sonner";
import "./onboarding.css";

const steps = [
  {
    id: "name",
    question: "What's your name?",
    hint: "We'll use this to personalise your experience",
    placeholder: "Enter your name",
    type: "text",
  },
  {
    id: "university",
    question: "Which university do you attend?",
    hint: "Helps us align content with your syllabus",
    placeholder: "e.g. VVP Engineering College, Rajkot",
    type: "text",
  },
  {
    id: "semester",
    question: "What semester or year are you in?",
    hint: "So we can suggest the right level of content",
    placeholder: "e.g. Semester 6 / 3rd year",
    type: "text",
  },
  {
    id: "goal",
    question: "What's your primary goal right now?",
    hint: "Pick the one that fits best",
    type: "chips",
    options: [
      "Ace my exams",
      "Build a career roadmap",
      "Research for MS/PhD abroad",
      "Improve my CGPA",
      "Learn specific skills",
    ],
  },
  {
    id: "subjects",
    question: "Which subjects are you focusing on?",
    hint: "Type a subject and press Enter to add tags",
    placeholder: "e.g. Theory of Computation",
    type: "tags",
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [inputValue, setInputValue] = useState("");
  const [subjectsList, setSubjectsList] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const step = steps[currentStep];
  const progress = ((currentStep + 1) / steps.length) * 100;

  // Auto-focus input when step changes
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, [currentStep]);

  async function saveAnswers(finalAnswers: Record<string, string>, skip = false) {
    try {
      const response = await fetch("/api/onboarding/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skip,
          name: finalAnswers.name || "",
          university: finalAnswers.university || "",
          semester: finalAnswers.semester || "",
          goal: finalAnswers.goal || "",
          subjects: subjectsList,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || "Failed to complete onboarding");
      }

      // Set cookie and localStorage to finalize
      window.localStorage.setItem("onboarding_done", "true");
      window.localStorage.removeItem("onboarding_deferred");
      document.cookie = "onboarding_deferred=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
      
      toast.success(skip ? "Onboarding skipped!" : "Profile setup complete!");
      window.location.href = "/";
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  }

  async function handleContinue() {
    const updatedVal = inputValue.trim();
    
    // Validation
    if (step.type === "text" && !updatedVal && step.id !== "semester") {
      toast.error("Please enter a response");
      return;
    }

    if (step.type === "chips" && !updatedVal) {
      toast.error("Please select an option");
      return;
    }

    if (step.type === "tags" && subjectsList.length === 0) {
      toast.error("Please add at least one subject");
      return;
    }

    const updated = { ...answers, [step.id]: step.type === "tags" ? subjectsList.join(", ") : updatedVal };
    setAnswers(updated);

    if (currentStep < steps.length - 1) {
      setCurrentStep((s) => s + 1);
      setInputValue("");
    } else {
      // Last step — save and redirect
      setLoading(true);
      await saveAnswers(updated, false);
    }
  }

  async function handleSkipAll() {
    setLoading(true);
    await saveAnswers(answers, true);
  }

  function handleSkipStep() {
    const updated = { ...answers, [step.id]: "" };
    setAnswers(updated);
    if (currentStep < steps.length - 1) {
      setCurrentStep((s) => s + 1);
      setInputValue("");
    } else {
      // Last step -> mark complete with skip
      setLoading(true);
      saveAnswers(updated, true);
    }
  }

  function handleChipSelect(option: string) {
    setInputValue(option);
  }

  // Tags input functions
  function handleAddTag() {
    const val = inputValue.trim();
    if (!val) return;
    if (subjectsList.includes(val)) {
      toast.error("Subject already added");
      return;
    }
    setSubjectsList((prev) => [...prev, val]);
    setInputValue("");
  }

  function handleRemoveTag(tag: string) {
    setSubjectsList((prev) => prev.filter((t) => t !== tag));
  }

  return (
    <div className="onboarding-page">
      {/* Topbar */}
      <div className="onboarding-topbar">
        <div className="onboarding-logo flex items-center">
          <img src="/logo-purple.png" alt="GradPath AI" className="h-10 w-auto object-contain" />
        </div>
        <button
          className="onboarding-skip-all"
          onClick={handleSkipAll}
          disabled={loading}
        >
          Skip setup
        </button>
      </div>

      {/* Progress bar */}
      <div className="onboarding-progress-track">
        <div
          className="onboarding-progress-bar"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Question area */}
      <div className="onboarding-body">
        <div className="onboarding-content" key={currentStep}>
          <p className="onboarding-step-count">
            {currentStep + 1} of {steps.length}
          </p>

          <h1 className="onboarding-question">{step.question}</h1>
          <p className="onboarding-hint">{step.hint}</p>

          {/* Text input */}
          {step.type === "text" && (
            <input
              ref={inputRef}
              autoFocus
              type="text"
              className="onboarding-input"
              placeholder={step.placeholder}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleContinue()}
            />
          )}

          {/* Chip selector */}
          {step.type === "chips" && (
            <div className="onboarding-chips">
              {step.options?.map((opt) => (
                <button
                  key={opt}
                  className={`onboarding-chip ${inputValue === opt ? "selected" : ""}`}
                  onClick={() => handleChipSelect(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}

          {/* Tags input */}
          {step.type === "tags" && (
            <div style={{ width: "100%" }}>
              {subjectsList.length > 0 && (
                <div className="onboarding-tags">
                  {subjectsList.map((tag) => (
                    <span key={tag} className="onboarding-tag">
                      {tag}
                      <button
                        type="button"
                        className="onboarding-tag-remove"
                        onClick={() => handleRemoveTag(tag)}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <input
                ref={inputRef}
                autoFocus
                type="text"
                className="onboarding-input"
                placeholder={step.placeholder}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
              />
            </div>
          )}

          {/* Actions */}
          <div className="onboarding-actions">
            <button
              className="onboarding-skip-step"
              onClick={handleSkipStep}
              disabled={loading}
            >
              Skip this
            </button>
            <button
              className="onboarding-continue"
              onClick={handleContinue}
              disabled={loading}
            >
              {currentStep === steps.length - 1 ? "Finish" : "Continue"}
              <span aria-hidden="true"> →</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
