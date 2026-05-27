'use client';

import React from 'react';
import Link from 'next/link';
import { Users, ArrowRight, MoreVertical, Copy, Check } from 'lucide-react';

interface ClassCardProps {
  id: string;
  name: string;
  description?: string;
  studentCount: number;
  accessCode: string;
  createdAt: string;
}

export function ClassCard({ id, name, description, studentCount, accessCode, createdAt }: ClassCardProps) {
  const [copied, setCopied] = React.useState(false);

  const copyCode = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard.writeText(accessCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Link href={`/teacher/class/${id}`} className="card-premium group" style={{
      display: 'flex', flexDirection: 'column', height: '100%',
      transition: 'transform 0.2s ease, box-shadow 0.2s ease',
      cursor: 'pointer', overflow: 'hidden'
    }}>
      <div style={{ padding: '1.25rem', flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: '32px', height: '32px', borderRadius: 'var(--rounded-md)',
            background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', fontSize: '1rem'
          }}>
            📚
          </div>
          <button style={{ color: 'var(--color-muted)', padding: '4px' }}>
            <MoreVertical size={16} />
          </button>
        </div>

        <h3 style={{
          fontSize: '1rem', fontWeight: 600, color: 'var(--color-ink)',
          marginBottom: '0.25rem', letterSpacing: '-0.01em'
        }}>
          {name}
        </h3>
        <p style={{
          fontSize: '0.8125rem', color: 'var(--color-body)',
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
          overflow: 'hidden', minHeight: '2.5rem', marginBottom: '1rem'
        }}>
          {description || 'No description provided.'}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', color: 'var(--color-muted)' }}>
            <Users size={14} />
            <span style={{ fontSize: '0.75rem', fontWeight: 500 }}>{studentCount} Students</span>
          </div>
        </div>
      </div>

      <div style={{
        padding: '0.75rem 1.25rem', background: 'var(--color-surface-strong)',
        borderTop: '1px solid var(--color-hairline)', display: 'flex',
        justifyContent: 'space-between', alignItems: 'center'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.6875rem', color: 'var(--color-muted)', fontWeight: 600, textTransform: 'uppercase' }}>
            Code:
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <code style={{
              background: 'var(--color-surface)', padding: '2px 6px',
              borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700,
              color: 'var(--color-ink)', border: '1px solid var(--color-hairline)'
            }}>
              {accessCode}
            </code>
            <button 
              onClick={copyCode}
              style={{
                padding: '4px', borderRadius: '4px', color: copied ? '#22c55e' : 'var(--color-muted)',
                transition: 'color 0.2s ease'
              }}
              title="Copy code"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
            </button>
          </div>
        </div>
        <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" style={{ color: 'var(--color-muted)' }} />
      </div>
    </Link>
  );
}
