"use client";

import React from "react";
import Link from "next/link";
import "./auth.css";

interface AuthCardProps {
  icon: React.ReactNode;
  title: string;
  subtitle: React.ReactNode;
  children: React.ReactNode;
}

/**
 * AuthCard — Reusable dark glassmorphism card wrapper for all auth pages.
 *
 * Renders:
 *  - Full-viewport dark background with academic doodle SVGs
 *  - Floating icon chip above the card
 *  - Frosted-glass card with title/subtitle
 *  - Footer chrome: "← BACK TO HOME" link, "N" avatar chip, 4-point star
 */
export default function AuthCard({ icon, title, subtitle, children }: AuthCardProps) {
  return (
    <div className="auth-page">
      {/* Background Academic Doodles */}
      <div className="auth-bg-illustrations" aria-hidden="true">
        {/* Ambient glow orbs */}
        <div className="orb orb-1" />
        <div className="orb orb-2" />

        {/* Diploma Scroll — left side, vertically centered */}
        <svg
          width="180"
          height="180"
          viewBox="0 0 180 180"
          style={{ left: "5%", top: "35%", transform: "rotate(-8deg)" }}
        >
          <rect x="40" y="30" width="100" height="120" rx="6" />
          <line x1="60" y1="60" x2="120" y2="60" />
          <line x1="60" y1="80" x2="120" y2="80" />
          <line x1="60" y1="100" x2="100" y2="100" />
          <path d="M80 130 L90 145 L100 130" />
          <circle cx="90" cy="135" r="8" />
          {/* Ribbon tails */}
          <path d="M82 143 L75 160" />
          <path d="M98 143 L105 160" />
        </svg>

        {/* Lightbulb with Rays — right side, upper third */}
        <svg
          width="160"
          height="160"
          viewBox="0 0 160 160"
          style={{ right: "8%", top: "15%", transform: "rotate(5deg)" }}
        >
          <path d="M80 30 C55 30 40 50 40 75 C40 95 55 105 60 115 L100 115 C105 105 120 95 120 75 C120 50 105 30 80 30Z" />
          <line x1="65" y1="120" x2="95" y2="120" />
          <line x1="68" y1="128" x2="92" y2="128" />
          <line x1="72" y1="136" x2="88" y2="136" />
          {/* Rays */}
          <line x1="80" y1="10" x2="80" y2="22" />
          <line x1="40" y1="20" x2="50" y2="30" />
          <line x1="120" y1="20" x2="110" y2="30" />
          <line x1="25" y1="55" x2="35" y2="60" />
          <line x1="135" y1="55" x2="125" y2="60" />
        </svg>

        {/* Atom / Orbital Rings — right side, lower-center */}
        <svg
          width="200"
          height="200"
          viewBox="0 0 200 200"
          style={{ right: "4%", bottom: "10%", transform: "rotate(12deg)" }}
        >
          <circle cx="100" cy="100" r="8" />
          <ellipse cx="100" cy="100" rx="70" ry="25" />
          <ellipse cx="100" cy="100" rx="70" ry="25" transform="rotate(60 100 100)" />
          <ellipse cx="100" cy="100" rx="70" ry="25" transform="rotate(120 100 100)" />
          {/* Electrons */}
          <circle cx="170" cy="100" r="5" />
          <circle cx="65" cy="60" r="5" />
          <circle cx="65" cy="140" r="5" />
        </svg>

        {/* Geometric Diamond/Stars */}
        <svg width="60" height="60" viewBox="0 0 60 60" style={{ left: "18%", top: "12%" }}>
          <polygon points="30,5 45,30 30,55 15,30" />
        </svg>
        <svg width="50" height="50" viewBox="0 0 50 50" style={{ right: "25%", bottom: "18%" }}>
          <polygon points="25,2 35,20 25,38 15,20" />
        </svg>
        <svg width="40" height="40" viewBox="0 0 40 40" style={{ left: "40%", bottom: "8%" }}>
          <polygon points="20,3 28,15 20,27 12,15" />
        </svg>

        {/* Small dots / circles */}
        <svg width="8" height="8" viewBox="0 0 8 8" style={{ left: "30%", top: "25%" }}>
          <circle cx="4" cy="4" r="3" />
        </svg>
        <svg width="6" height="6" viewBox="0 0 6 6" style={{ right: "35%", top: "30%" }}>
          <circle cx="3" cy="3" r="2.5" />
        </svg>
        <svg width="8" height="8" viewBox="0 0 8 8" style={{ left: "65%", top: "60%" }}>
          <circle cx="4" cy="4" r="3" />
        </svg>
        <svg width="5" height="5" viewBox="0 0 5 5" style={{ left: "12%", bottom: "30%" }}>
          <circle cx="2.5" cy="2.5" r="2" />
        </svg>
        <svg width="7" height="7" viewBox="0 0 7 7" style={{ right: "15%", top: "55%" }}>
          <circle cx="3.5" cy="3.5" r="2.5" />
        </svg>
        <svg width="4" height="4" viewBox="0 0 4 4" style={{ left: "50%", top: "8%" }}>
          <circle cx="2" cy="2" r="1.5" />
        </svg>
      </div>

      {/* Main Content */}
      <div className="auth-card-container">
        {/* Floating Icon Chip */}
        <div className="auth-icon-chip">{icon}</div>

        {/* Card */}
        <div className="auth-card">
          {/* Header */}
          <div className="auth-card-header">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>

          {/* Form Content */}
          {children}
        </div>

        {/* Footer: Back to Home */}
        <div className="auth-footer">
          <Link href="/" className="auth-footer-link">
            ← BACK TO HOME
          </Link>
        </div>
      </div>

      {/* Bottom Chrome */}
      <div className="auth-avatar-chip" aria-hidden="true">N</div>
      <div className="auth-star-icon" aria-hidden="true">✦</div>
    </div>
  );
}
