'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Briefcase, Building2, MapPin, DollarSign, FileText, Tag, Loader2, CheckCircle } from 'lucide-react';

const SKILL_OPTIONS = [
  'Python', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js',
  'Java', 'C++', 'SQL', 'Machine Learning', 'Data Science', 'DevOps',
  'AWS', 'Docker', 'Kubernetes', 'Flutter', 'Swift', 'Go',
  'Rust', 'GraphQL', 'MongoDB', 'PostgreSQL', 'TensorFlow', 'PyTorch',
];

export default function CreateJobPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: '',
    company: '',
    location: '',
    salary_range: '',
    description: '',
    required_skills: [] as string[],
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const toggleSkill = (skill: string) => {
    setForm((prev) => ({
      ...prev,
      required_skills: prev.required_skills.includes(skill)
        ? prev.required_skills.filter((s) => s !== skill)
        : [...prev.required_skills, skill],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/recruiter/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create job');
      }

      setSuccess(true);
      setTimeout(() => router.push('/recruiter'), 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <CheckCircle size={48} style={{ color: '#22c55e', margin: '0 auto 1rem' }} />
          <h2 style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--color-ink)', marginBottom: '0.5rem' }}>
            Job Posted Successfully!
          </h2>
          <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>
            Redirecting to dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '680px' }}>
      <h1 style={{
        fontSize: '1.75rem', fontWeight: 600, color: 'var(--color-ink)',
        letterSpacing: '-0.02em', fontFamily: 'var(--font-display)', marginBottom: '0.25rem'
      }}>
        Post a New Job
      </h1>
      <p style={{ color: 'var(--color-body)', fontSize: '0.875rem', marginBottom: '2rem' }}>
        Reach top students across universities in India
      </p>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Job Title */}
        <FormField label="Job Title" icon={<Briefcase size={16} />} required>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Frontend Developer Intern"
            style={inputStyle}
          />
        </FormField>

        {/* Company */}
        <FormField label="Company Name" icon={<Building2 size={16} />} required>
          <input
            type="text"
            required
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
            placeholder="e.g. Acme Technologies"
            style={inputStyle}
          />
        </FormField>

        {/* Location + Salary */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <FormField label="Location" icon={<MapPin size={16} />}>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="e.g. Bangalore, Remote"
              style={inputStyle}
            />
          </FormField>
          <FormField label="Salary Range" icon={<DollarSign size={16} />}>
            <input
              type="text"
              value={form.salary_range}
              onChange={(e) => setForm({ ...form, salary_range: e.target.value })}
              placeholder="e.g. ₹5-8 LPA"
              style={inputStyle}
            />
          </FormField>
        </div>

        {/* Description */}
        <FormField label="Job Description" icon={<FileText size={16} />}>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe the role, responsibilities, and requirements..."
            rows={5}
            style={{ ...inputStyle, resize: 'vertical', minHeight: '120px' }}
          />
        </FormField>

        {/* Skills */}
        <div>
          <label style={{ ...labelStyle, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
            <Tag size={16} /> Required Skills
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {SKILL_OPTIONS.map((skill) => {
              const selected = form.required_skills.includes(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => toggleSkill(skill)}
                  style={{
                    padding: '0.375rem 0.75rem',
                    borderRadius: 'var(--rounded-pill)',
                    fontSize: '0.75rem', fontWeight: 500,
                    border: `1px solid ${selected ? 'rgba(59, 130, 246, 0.4)' : 'var(--color-hairline)'}`,
                    background: selected ? 'rgba(59, 130, 246, 0.1)' : 'var(--color-surface-strong)',
                    color: selected ? '#3b82f6' : 'var(--color-body)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {selected ? '✓ ' : ''}{skill}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div style={{
            padding: '0.75rem', borderRadius: 'var(--rounded-md)',
            background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)',
            color: '#ef4444', fontSize: '0.8125rem',
          }}>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary"
          style={{ width: '100%', justifyContent: 'center', height: '48px', fontSize: '0.9375rem' }}
        >
          {submitting ? <Loader2 size={18} className="animate-spin" /> : 'Publish Job Posting'}
        </button>
      </form>
    </div>
  );
}

/* --- Helper Components --- */

function FormField({ label, icon, required, children }: {
  label: string; icon?: React.ReactNode; required?: boolean; children: React.ReactNode;
}) {
  return (
    <div>
      <label style={labelStyle}>
        {icon}
        {label}
        {required && <span style={{ color: '#ef4444' }}>*</span>}
      </label>
      {children}
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: 'flex', alignItems: 'center', gap: '0.375rem',
  fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-ink)',
  marginBottom: '0.5rem',
};

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '0.75rem 1rem',
  background: 'var(--color-surface-strong)', border: '1px solid var(--color-hairline)',
  borderRadius: 'var(--rounded-md)', color: 'var(--color-ink)',
  fontSize: '0.8125rem', outline: 'none', fontFamily: 'inherit',
};
