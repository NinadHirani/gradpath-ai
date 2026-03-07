"use client";

import Header from "../components/Header";

export default function AboutPage() {
  return (
    <div className="app-container">
      <Header />
      <main className="main-content" style={{ maxWidth: 780, margin: "0 auto", padding: "40px 24px" }}>
        <h1 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: 16 }}>About AI Academic Strategist</h1>
        <p style={{ fontSize: "1.05rem", lineHeight: 1.7, marginBottom: 14 }}>
          AI Academic Strategist is a study intelligence workspace designed to help students prepare
          faster with focused prompts, contextual chat, and AI-assisted learning workflows.
        </p>
        <h2 style={{ fontSize: "1.3rem", fontWeight: 600, marginTop: 24, marginBottom: 10 }}>Core Features</h2>
        <ul style={{ lineHeight: 1.9, paddingLeft: 24 }}>
          <li>Study Mode for guided explanations and exam prep</li>
          <li>DeepExplore for structured breakdowns of complex topics</li>
          <li>Academic Copilot for roadmap generation and topic expansion</li>
          <li>Prompt Sandbox for reusable and customizable prompt templates</li>
          <li>PYQ tools for analysis and answer-generation workflows</li>
        </ul>
      </main>
    </div>
  );
}
