"use client";

import { useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { PYQPatternViz, TopicRecommendations } from "@/components/PYQWidgets";
import styles from "./page.module.css";

type UploadedPaper = {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  yearHint?: number;
  seasonHint?: string;
};

type Progress = {
  stage: string;
  status: string;
  progressPercent: number;
  message: string;
  updatedAt: string;
};

type ExtractedQuestion = {
  id: string;
  questionNumber?: string;
  questionText: string;
  marks: number;
  paperYear: number;
  paperSeason?: string;
};

type Cluster = {
  id: string;
  canonicalQuestion: string;
  frequency: number;
  yearsAsked: string[];
  marksValues: number[];
  averageMarks: number;
  sampleVariants: string[];
};

type Analysis = {
  questionAnalytics: Array<{
    clusterId: string;
    canonicalQuestion: string;
    frequency: number;
    yearsAsked: string[];
    averageMarks: number;
    probabilityScore: number;
    marksValues: number[];
  }>;
  mostImportantTopics: Array<{ topic: string; frequency: number; averageMarks: number }>;
  marksDistributionByTopic: Record<string, Array<{ bucket: string; count: number; percentage: number }>>;
};

type GeneratedAnswer = {
  id: string;
  question: string;
  marks: number;
  frequency: number;
  yearsAsked: string[];
  answer: string;
  figure: string | null;
  table: string | null;
};

const STAGES = [
  { key: "parsing_papers", label: "Parsing papers" },
  { key: "extracting_questions", label: "Extracting questions" },
  { key: "detecting_duplicates", label: "Detecting duplicates" },
  { key: "analyzing_frequency", label: "Analyzing frequency" },
  { key: "generating_answers", label: "Generating answers" },
];

export default function PyqPage() {
  const [subject, setSubject] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [jobId, setJobId] = useState<string>("");
  const [uploadedPapers, setUploadedPapers] = useState<UploadedPaper[]>([]);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [extractedQuestions, setExtractedQuestions] = useState<ExtractedQuestion[]>([]);
  const [clusters, setClusters] = useState<Cluster[]>([]);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [generatedAnswers, setGeneratedAnswers] = useState<GeneratedAnswer[]>([]);
  const [generationMode, setGenerationMode] = useState<"all" | "top_repeated">("all");
  const [topLimit, setTopLimit] = useState(10);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"upload" | "patterns">("upload");

  const canUpload = useMemo(() => subject.trim().length > 0 && files.length > 0, [subject, files]);
  const canAnalyze = useMemo(() => Boolean(jobId), [jobId]);

  async function uploadPapers() {
    if (!canUpload) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("subject", subject.trim());
      files.forEach((file) => formData.append("files", file));

      const response = await fetch("/api/pyq/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Upload failed");
      }

      setJobId(data.jobId);
      setUploadedPapers(Array.isArray(data.papers) ? data.papers : []);
      setProgress(data.progress || null);
      setExtractedQuestions([]);
      setClusters([]);
      setAnalysis(null);
      setGeneratedAnswers([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setIsLoading(false);
    }
  }

  async function runAnalysisPipeline() {
    if (!canAnalyze) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const extractRes = await fetch("/api/pyq/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });
      const extractData = await extractRes.json();
      if (!extractRes.ok) {
        throw new Error(extractData?.error || "Extraction failed");
      }
      setExtractedQuestions(Array.isArray(extractData.extractedQuestions) ? extractData.extractedQuestions : []);
      setProgress(extractData.progress || null);

      const clusterRes = await fetch("/api/pyq/cluster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });
      const clusterData = await clusterRes.json();
      if (!clusterRes.ok) {
        throw new Error(clusterData?.error || "Clustering failed");
      }
      setClusters(Array.isArray(clusterData.clusters) ? clusterData.clusters : []);
      setProgress(clusterData.progress || null);

      const analysisRes = await fetch(`/api/pyq/analysis?jobId=${encodeURIComponent(jobId)}`);
      const analysisData = await analysisRes.json();
      if (!analysisRes.ok) {
        throw new Error(analysisData?.error || "Analysis failed");
      }
      setAnalysis(analysisData.analysis || null);
      setProgress(analysisData.progress || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pipeline failed");
    } finally {
      setIsLoading(false);
    }
  }

  async function generateAnswers() {
    if (!jobId) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/pyq/generate-answers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, mode: generationMode, limit: topLimit }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Generation failed");
      }

      setGeneratedAnswers(Array.isArray(data.generatedAnswers) ? data.generatedAnswers : []);
      setProgress(data.progress || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setIsLoading(false);
    }
  }

  async function exportBooklet() {
    if (!jobId) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/pyq/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || "Export failed");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `pyq-answer-booklet-${Date.now()}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed");
    } finally {
      setIsLoading(false);
    }
  }

  function stageStatus(stageKey: string): "pending" | "active" | "done" {
    if (!progress) {
      return "pending";
    }

    if (progress.stage === stageKey && progress.status === "running") {
      return "active";
    }

    const stageOrder = STAGES.map((s) => s.key);
    const currentIndex = stageOrder.indexOf(progress.stage);
    const stageIndex = stageOrder.indexOf(stageKey);
    if (currentIndex > stageIndex || progress.stage === "completed") {
      return "done";
    }

    return "pending";
  }

  return (
    <main className="main-content container-premium section-spacing">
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
          📋 Upload & Analyze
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

      <section className={`card-premium ${styles.sectionCard}`}>
        <h2>1. Subject Input</h2>
        <label className={styles.srOnly} htmlFor="pyq-subject-input">
          Subject name
        </label>
        <input
          id="pyq-subject-input"
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          placeholder="Enter subject name (e.g., Operating Systems, Physics, Management)"
          className={styles.fullInput}
        />
      </section>

      <section className={`card-premium ${styles.sectionCard}`}>
        <h2>2. Multi-file Upload</h2>
        <label className={styles.srOnly} htmlFor="pyq-file-upload">
          Upload PYQ files
        </label>
        <input
          id="pyq-file-upload"
          type="file"
          multiple
          accept=".pdf,image/*"
          onChange={(event) => setFiles(Array.from(event.target.files || []))}
          className={styles.fileInput}
        />
        <div className={styles.helperText}>
          {files.length ? `${files.length} file(s) selected` : "No files selected"}
        </div>
        <button className={`btn-premium ${styles.topGap}`} disabled={!canUpload || isLoading} onClick={uploadPapers}>
          {isLoading ? "Working..." : "Upload Papers"}
        </button>

        {uploadedPapers.length > 0 && (
          <div className={styles.topGap}>
            <h3>Uploaded Papers</h3>
            <ul>
              {uploadedPapers.map((paper) => (
                <li key={paper.id}>
                  {paper.fileName} ({paper.mimeType}) {paper.yearHint ? `- ${paper.yearHint}` : ""}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className={`card-premium ${styles.sectionCard}`}>
        <h2>3. Processing Status</h2>
        <button className="btn-premium" disabled={!canAnalyze || isLoading} onClick={runAnalysisPipeline}>
          {isLoading ? "Processing..." : "Start Analysis"}
        </button>
        <div className={styles.topGap}>
          {STAGES.map((stage) => {
            const status = stageStatus(stage.key);
            return (
              <div key={stage.key} className={styles.stageRow}>
                <strong>
                  {status === "done" ? "Done" : status === "active" ? "Running" : "Pending"}
                </strong>
                <span>{stage.label}</span>
              </div>
            );
          })}
        </div>
        {progress && (
          <p className={styles.helperText}>
            {progress.message} ({progress.progressPercent}%)
          </p>
        )}
      </section>

      {error && (
        <section className={`card-premium ${styles.sectionCard} ${styles.errorText}`}>
          {error}
        </section>
      )}

      <section className={`card-premium ${styles.sectionCard}`}>
        <h2>4. Extracted Questions</h2>
        {extractedQuestions.length === 0 ? (
          <p>No extracted questions yet.</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th>Q No</th>
                  <th>Question</th>
                  <th>Marks</th>
                  <th>Paper</th>
                </tr>
              </thead>
              <tbody>
                {extractedQuestions.map((q) => (
                  <tr key={q.id}>
                    <td>{q.questionNumber || "-"}</td>
                    <td>{q.questionText}</td>
                    <td>{q.marks}</td>
                    <td>{q.paperSeason || q.paperYear}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={`card-premium ${styles.sectionCard}`}>
        <h2>5. Consolidated PYQs</h2>
        {clusters.length === 0 ? (
          <p>No consolidated questions yet.</p>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.dataTable}>
              <thead>
                <tr>
                  <th>Canonical Question</th>
                  <th>Frequency</th>
                  <th>Years Asked</th>
                  <th>Marks</th>
                </tr>
              </thead>
              <tbody>
                {clusters.map((cluster) => (
                  <tr key={cluster.id}>
                    <td>{cluster.canonicalQuestion}</td>
                    <td>{cluster.frequency}</td>
                    <td>{cluster.yearsAsked.join(", ")}</td>
                    <td>{cluster.marksValues.join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={`card-premium ${styles.sectionCard}`}>
        <h2>6. Generated Answers</h2>
        <div className={styles.controlsRow}>
          <label className={styles.srOnly} htmlFor="pyq-generation-mode">
            Generation mode
          </label>
          <select
            id="pyq-generation-mode"
            title="Select generation mode"
            value={generationMode}
            onChange={(event) => setGenerationMode(event.target.value as "all" | "top_repeated")}
            className={styles.selectControl}
          >
            <option value="all">Generate answers for all consolidated questions</option>
            <option value="top_repeated">Generate answers for top repeated questions</option>
          </select>
          <label className={styles.srOnly} htmlFor="pyq-top-limit">
            Top repeated limit
          </label>
          <input
            id="pyq-top-limit"
            type="number"
            min={1}
            max={100}
            title="Number of top repeated questions"
            placeholder="Top N"
            value={topLimit}
            onChange={(event) => setTopLimit(Number(event.target.value) || 10)}
            className={styles.numberControl}
          />
          <button className="btn-premium" disabled={!clusters.length || isLoading} onClick={generateAnswers}>
            {isLoading ? "Generating..." : "Generate Answers"}
          </button>
        </div>

        {analysis && (
          <div className={styles.topGap}>
            <h3>Topic Frequency Analysis</h3>
            <div className={styles.tableWrap}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Topic</th>
                    <th>Times Asked</th>
                    <th>Average Marks</th>
                    <th>Priority</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.mostImportantTopics.map((t) => (
                    <tr key={t.topic}>
                      <td>{t.topic}</td>
                      <td>{t.frequency}</td>
                      <td>{t.averageMarks.toFixed(1)}</td>
                      <td>
                        <span className={t.frequency >= 5 ? styles.priorityHigh : t.frequency >= 3 ? styles.priorityMed : styles.priorityLow}>
                          {t.frequency >= 5 ? "🔴 High" : t.frequency >= 3 ? "🟡 Medium" : "🟢 Low"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className={styles.topGap}>Marks Distribution</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analysis.mostImportantTopics.slice(0, 10)} margin={{ top: 20, right: 30, left: 0, bottom: 20 }}>
                <XAxis dataKey="topic" tick={{ fontSize: 11 }} angle={-30} textAnchor="end" interval={0} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="frequency" fill="#6366f1" name="Times Asked" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className={styles.topGap}>
          {generatedAnswers.length === 0 ? (
            <p>No generated answers yet.</p>
          ) : (
            generatedAnswers.map((entry) => (
              <article key={entry.id} className={styles.answerCard}>
                <p><strong>Question:</strong> {entry.question}</p>
                <p><strong>Marks:</strong> {entry.marks}</p>
                <p><strong>Frequency:</strong> {entry.frequency} times</p>
                <p><strong>Asked in:</strong> {entry.yearsAsked.join(", ")}</p>
                <p><strong>Answer:</strong></p>
                <pre className={styles.preWrap}>{entry.answer}</pre>
                <p><strong>Figure:</strong></p>
                <pre className={styles.preWrap}>{entry.figure || "No figure required"}</pre>
                <p><strong>Table:</strong></p>
                <pre className={styles.preWrap}>{entry.table || "No table required"}</pre>
              </article>
            ))
          )}
        </div>
      </section>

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
                Go to Upload & Analyze →
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
