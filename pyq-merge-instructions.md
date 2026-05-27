# PYQ Section Merge — Claude Code Instructions

## Summary
The nav had two separate entries for PYQ-related pages (`/pyq` and `/pyq-analysis`) that were doing similar things and wasting header space. This change merges them into a single **PYQ Hub** page at `/pyq` with an internal tab switcher.

---

## File 1: `app/components/Header.tsx`

**Change:** Replace the two PYQ nav items with one.

Find this:
```ts
{ href: "/pyq", label: "Past Papers", icon: "📋" },
{ href: "/pyq-analysis", label: "PYQ Patterns", icon: "📊" },
```

Replace with:
```ts
{ href: "/pyq", label: "PYQ Hub", icon: "📋" },
```

---

## File 2: `app/pyq/page.tsx`

### Change A — Add import for PYQWidgets

At the top of the file, after the existing imports, add:
```ts
import { PYQPatternViz, TopicRecommendations } from "@/components/PYQWidgets";
```

### Change B — Add `activeTab` state

Inside `PyqPage()`, after the existing state declarations (near `isLoading` and `error`), add:
```ts
const [activeTab, setActiveTab] = useState<"upload" | "patterns">("upload");
```

### Change C — Update the hero section and add tab switcher

Find:
```tsx
<div className="hero-section">
  <h1 className="hero-title">AI Past Paper Analyzer + Answer Generator</h1>
  <p className="hero-subtitle">Upload exam papers, detect repeated PYQs, and generate exam-ready answer booklets.</p>
</div>
```

Replace with:
```tsx
<div className="hero-section">
  <h1 className="hero-title">PYQ Hub</h1>
  <p className="hero-subtitle">Upload exam papers, detect repeated PYQs, generate answer booklets — and see pattern insights in one place.</p>
</div>

{/* Tab Switcher */}
<div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem", borderBottom: "2px solid var(--border-subtle)" }}>
  <button
    onClick={() => setActiveTab("upload")}
    style={{
      padding: "0.6rem 1.4rem",
      fontWeight: 600,
      fontSize: "0.95rem",
      border: "none",
      background: "transparent",
      cursor: "pointer",
      color: activeTab === "upload" ? "var(--accent-purple)" : "var(--text-secondary)",
      borderBottom: activeTab === "upload" ? "2px solid var(--accent-purple)" : "2px solid transparent",
      marginBottom: "-2px",
      transition: "color 0.2s",
    }}
  >
    📋 Upload &amp; Analyze
  </button>
  <button
    onClick={() => setActiveTab("patterns")}
    style={{
      padding: "0.6rem 1.4rem",
      fontWeight: 600,
      fontSize: "0.95rem",
      border: "none",
      background: "transparent",
      cursor: "pointer",
      color: activeTab === "patterns" ? "var(--accent-purple)" : "var(--text-secondary)",
      borderBottom: activeTab === "patterns" ? "2px solid var(--accent-purple)" : "2px solid transparent",
      marginBottom: "-2px",
      transition: "color 0.2s",
    }}
  >
    📊 Pattern Insights
    {analysis && <span style={{ marginLeft: "6px", fontSize: "0.75rem", background: "var(--accent-purple)", color: "#fff", borderRadius: "999px", padding: "1px 7px" }}>Live</span>}
  </button>
</div>

{/* ── UPLOAD & ANALYZE TAB ── */}
{activeTab === "upload" && (<>
```

> ⚠️ The `<>` opens a fragment that wraps all the existing section cards. Do NOT remove any of the existing sections below — just wrap them.

### Change D — Close the upload tab fragment and add Pattern Insights tab

Find the very last section in the return block:
```tsx
      <section className={`card-premium ${styles.sectionCard}`}>
        <h2>7. Export Options</h2>
        <button className="btn-premium" disabled={!generatedAnswers.length || isLoading} onClick={exportBooklet}>
          {isLoading ? "Exporting..." : "Export Answer Booklet PDF"}
        </button>
      </section>
    </main>
  );
}
```

Replace with:
```tsx
      <section className={`card-premium ${styles.sectionCard}`}>
        <h2>7. Export Options</h2>
        <button className="btn-premium" disabled={!generatedAnswers.length || isLoading} onClick={exportBooklet}>
          {isLoading ? "Exporting..." : "Export Answer Booklet PDF"}
        </button>
      </section>
      </>)}

      {/* ── PATTERN INSIGHTS TAB ── */}
      {activeTab === "patterns" && (
        <div>
          {analysis ? (
            <>
              <p style={{ color: "var(--text-secondary)", marginBottom: "1.5rem", fontSize: "0.9rem" }}>
                Showing live patterns from your uploaded papers for <strong>{subject || "current session"}</strong>.
              </p>
              <PYQPatternViz
                data={analysis.mostImportantTopics.map((t) => ({ name: t.topic, frequency: t.frequency }))}
                title="Topic Appearance Frequency"
              />
              <TopicRecommendations
                analysis={{
                  topicFrequency: analysis.mostImportantTopics.map((t) => ({
                    name: t.topic,
                    frequency: t.frequency,
                  })),
                }}
              />
              <div style={{ marginTop: "1.5rem" }}>
                <h3 style={{ marginBottom: "1rem" }}>Marks Distribution by Topic</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={analysis.mostImportantTopics.slice(0, 10)}
                    margin={{ top: 20, right: 30, left: 0, bottom: 20 }}
                  >
                    <XAxis dataKey="topic" tick={{ fontSize: 11 }} angle={-30} textAnchor="end" interval={0} />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="averageMarks" fill="#6366f1" name="Avg Marks" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          ) : (
            <div
              style={{
                textAlign: "center",
                padding: "3rem 1.5rem",
                color: "var(--text-secondary)",
                border: "2px dashed var(--border-subtle)",
                borderRadius: "12px",
              }}
            >
              <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>📊</div>
              <h3 style={{ marginBottom: "0.5rem", color: "var(--text-primary)" }}>No patterns yet</h3>
              <p style={{ marginBottom: "1.5rem" }}>
                Upload your past papers and run the analysis to see topic frequency, marks distribution, and study priority insights here.
              </p>
              <button
                className="btn-premium"
                onClick={() => setActiveTab("upload")}
              >
                Go to Upload &amp; Analyze →
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
```

---

## File 3: `app/pyq-analysis/page.tsx`

**Change:** Replace the entire file content with a redirect (the page is now merged into `/pyq`).

```tsx
import { redirect } from "next/navigation";

// This route is now merged into /pyq (PYQ Hub tab: "Pattern Insights")
export default function PYQAnalysisRedirect() {
  redirect("/pyq");
}
```

---

## How it works after the change

| Before | After |
|---|---|
| Two nav items: "Past Papers" + "PYQ Patterns" | One nav item: "PYQ Hub" |
| `/pyq` — upload & pipeline only | `/pyq` — tab 1: Upload & Analyze (unchanged pipeline) |
| `/pyq-analysis` — static pattern chart | `/pyq` — tab 2: Pattern Insights (PYQPatternViz + recommendations + marks chart) |
| `/pyq-analysis` as standalone route | `/pyq-analysis` redirects → `/pyq` |

**Pattern Insights tab behaviour:**
- Before running analysis → shows an empty state with a CTA button back to the Upload tab
- After running analysis → auto-populates with live data from the session; tab shows a purple **Live** badge
