'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Briefcase, Users, FileText } from 'lucide-react';

const RECRUITER_NAV = [
  { href: '/recruiter', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { href: '/recruiter/jobs/create', label: 'Post a Job', icon: <Briefcase size={18} /> },
  { href: '/recruiter/candidates', label: 'Browse Talent', icon: <Users size={18} /> },
];

export default function RecruiterLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div style={{ display: 'flex', minHeight: '100vh', paddingTop: 'var(--nav-height)' }}>
      {/* Sidebar */}
      <aside style={{
        width: '240px', flexShrink: 0,
        borderRight: '1px solid var(--color-hairline)',
        background: 'var(--color-canvas-soft)',
        padding: '1.5rem 0.75rem',
        position: 'sticky', top: 'var(--nav-height)', height: 'calc(100vh - var(--nav-height))',
        overflowY: 'auto',
      }}>
        <div style={{
          marginBottom: '1.5rem', padding: '0 0.75rem',
          fontSize: '0.6875rem', fontWeight: 600, color: 'var(--color-muted)',
          textTransform: 'uppercase', letterSpacing: '0.08em',
        }}>
          Recruiter Portal
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          {RECRUITER_NAV.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.625rem',
                  padding: '0.625rem 0.75rem',
                  borderRadius: 'var(--rounded-md)',
                  fontSize: '0.8125rem', fontWeight: 500,
                  color: isActive ? 'var(--color-ink)' : 'var(--color-body)',
                  background: isActive ? 'var(--color-surface-card)' : 'transparent',
                  border: isActive ? '1px solid var(--color-hairline)' : '1px solid transparent',
                  textDecoration: 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, padding: '2rem', overflow: 'auto' }}>
        {children}
      </main>
    </div>
  );
}
