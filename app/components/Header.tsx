"use client";

import React from "react";
import Link from "next/link";

export default function Header() {
  return (
    <header className="header">
      <div className="header-content container-premium">
        <div className="logo">
          <span className="logo-icon">🧠</span>
          <span className="logo-text">AI Academic Strategist</span>
        </div>
        <nav className="nav-links">
          <Link href="/" className="nav-link">Home</Link>
          <Link href="/dashboard" className="nav-link">📈 Dashboard</Link>
          <Link href="/career" className="nav-link">💼 Career</Link>
          <Link href="/pyq" className="nav-link">📋 Past Papers</Link>
          <Link href="/copilot" className="nav-link nav-link-copilot">🎓 Academic Copilot</Link>
          <Link href="/sandbox" className="nav-link nav-link-sandbox">🧪 Mini GPT Lab</Link>
          <Link href="/about" className="nav-link">About</Link>
        </nav>
      </div>
    </header>
  );
}

