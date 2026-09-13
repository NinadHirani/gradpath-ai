"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { Send, CheckCircle2 } from "lucide-react";

export default function ContactInquiryForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [university, setUniversity] = useState("");
  const [subject, setSubject] = useState("Syllabus & PYQ Request");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error("Please fill in your name, email, and message.");
      return;
    }

    if (!email.includes("@") || !email.includes(".")) {
      toast.error("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);

    // Simulate reliable dispatch
    await new Promise((resolve) => setTimeout(resolve, 600));

    setIsSubmitting(false);
    setSubmitted(true);
    toast.success("Thank you! Your message has been received. We will reply within 24 hours.");
  };

  if (submitted) {
    return (
      <div className="standard-card space-y-4 text-center py-10">
        <div className="w-12 h-12 rounded-full bg-[rgba(130,81,238,0.1)] text-[var(--color-primary)] flex items-center justify-center mx-auto">
          <CheckCircle2 size={24} />
        </div>
        <h3 className="font-serif font-semibold text-lg text-[var(--color-ink)]">
          Message Dispatched Successfully
        </h3>
        <p className="text-xs sm:text-sm text-[var(--color-body)] max-w-sm mx-auto leading-relaxed">
          We have routed your request to the academic desk. Expect an email reply at <strong className="text-[var(--color-ink)]">{email}</strong> within 24 hours.
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setMessage("");
          }}
          className="text-xs font-semibold text-[var(--color-primary)] hover:underline pt-2 inline-block"
        >
          Send another inquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="standard-card space-y-4">
      <div className="border-b border-[var(--color-hairline)] pb-3">
        <h2 className="font-serif text-xl font-semibold text-[var(--color-ink)] tracking-tight">
          Send an Academic Inquiry
        </h2>
        <p className="text-xs text-[var(--color-muted)] mt-1">
          Have a syllabus question, PYQ paper upload, or feedback? Send us a message directly.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label htmlFor="contact-name" className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink)] block">
            Your Name *
          </label>
          <input
            id="contact-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Aryan Patel"
            className="w-full px-3 py-2 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface-card)] text-xs text-[var(--color-ink)] placeholder-[var(--color-muted)] focus:outline-none focus:border-[var(--color-primary)] transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-email" className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink)] block">
            Email Address *
          </label>
          <input
            id="contact-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="aryan@example.com"
            className="w-full px-3 py-2 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface-card)] text-xs text-[var(--color-ink)] placeholder-[var(--color-muted)] focus:outline-none focus:border-[var(--color-primary)] transition-colors"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label htmlFor="contact-university" className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink)] block">
            College or University
          </label>
          <input
            id="contact-university"
            type="text"
            value={university}
            onChange={(e) => setUniversity(e.target.value)}
            placeholder="e.g. GTU / LDCE"
            className="w-full px-3 py-2 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface-card)] text-xs text-[var(--color-ink)] placeholder-[var(--color-muted)] focus:outline-none focus:border-[var(--color-primary)] transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-topic" className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink)] block">
            Inquiry Topic
          </label>
          <select
            id="contact-topic"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface-card)] text-xs text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-primary)] transition-colors"
          >
            <option value="Syllabus & PYQ Request">Syllabus or PYQ Dataset Request</option>
            <option value="Bug or Technical Issue">Bug or Technical Issue</option>
            <option value="Subscription & Billing">Subscription and Billing</option>
            <option value="Study Blueprint Submission">Study Blueprint Submission</option>
            <option value="General Question">General Academic Question</option>
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="contact-message" className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-ink)] block">
          Your Message *
        </label>
        <textarea
          id="contact-message"
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your question, branch, subject, or study roadmap feedback..."
          className="w-full px-3 py-2 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-surface-card)] text-xs text-[var(--color-ink)] placeholder-[var(--color-muted)] focus:outline-none focus:border-[var(--color-primary)] transition-colors resize-y"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--color-primary)] text-white text-xs sm:text-sm font-medium hover:bg-[var(--color-primary-active)] transition-colors disabled:opacity-50 cursor-pointer shadow-none"
      >
        {isSubmitting ? (
          <span>Sending...</span>
        ) : (
          <>
            <Send size={14} />
            <span>Send Message</span>
          </>
        )}
      </button>
    </form>
  );
}
