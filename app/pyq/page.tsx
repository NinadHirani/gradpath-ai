"use client";

import { useCallback, useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { PYQPatternViz, TopicRecommendations } from "@/components/PYQWidgets";
import { toast } from "sonner";
import styles from "./page.module.css";

/* ── Types ── */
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

/* ── Pipeline stages ── */
const STAGES = [
  { key: "parsing_papers", label: "Parsing Papers", desc: "Extracting text from uploaded files" },
  { key: "extracting_questions", label: "Extracting Questions", desc: "Identifying individual questions" },
  { key: "detecting_duplicates", label: "Detecting Duplicates", desc: "Clustering similar questions" },
  { key: "analyzing_frequency", label: "Analyzing Patterns", desc: "Computing frequency and weightage" },
];

/* ── Helpers ── */
function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/* ══════════════════════════════════════════════════════════════════════════════
   PYQ Hub Page
   ══════════════════════════════════════════════════════════════════════════════ */
export default function PyqPage() {
  /* ── Core state ── */
  const [subject, setSubject] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [jobId, setJobId] = useState<string>("");
  const [uploadedPapers, setUploadedPapers] = useState<UploadedPaper[]>([]);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [extractedQuestions, setExtractedQuestions] = useState<ExtractedQuestion[]>([]);
  const [clusters, setClusters] = useState<Cluster[]>([]);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [generatedAnswers, setGeneratedAnswers] = useState<GeneratedAnswer[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"upload" | "patterns">("upload");

  /* ── Checklist state ── */
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"frequency" | "marks">("frequency");

  /* ── Accordion state ── */
  const [openAnswerIds, setOpenAnswerIds] = useState<Set<string>>(new Set());

  /* ── Drag state ── */
  const [isDragOver, setIsDragOver] = useState(false);

  const canUpload = useMemo(() => !jobId && subject.trim().length > 0 && files.length > 0 && files.length <= 5 && files.reduce((n, file) => n + file.size, 0) <= 4 * 1024 * 1024, [subject, files, jobId]);

  /* ── File management ── */
  const addFiles = useCallback((newFiles: FileList | File[]) => {
    setFiles((prev) => [...prev, ...Array.from(newFiles)]);
  }, []);

  const removeFile = useCallback((index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);

  /* ── Upload + auto-run pipeline ── */
  async function uploadAndAnalyze() {
    if (!canUpload) return;

    setIsLoading(true);
    setError(null);
    setGeneratedAnswers([]);
    setSelectedIds(new Set());

    try {
      // Step 1: Upload
      const formData = new FormData();
      formData.append("subject", subject.trim());
      files.forEach((file) => formData.append("files", file));

      const uploadRes = await fetch("/api/pyq/upload", { method: "POST", body: formData });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) throw new Error(uploadData?.error || "Upload failed");

      setJobId(uploadData.jobId);
      setUploadedPapers(Array.isArray(uploadData.papers) ? uploadData.papers : []);
      setProgress(uploadData.progress || null);

      const currentJobId = uploadData.jobId;

      // Step 2: Extract
      const extractRes = await fetch("/api/pyq/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: currentJobId }),
      });
      const extractData = await extractRes.json();
      if (!extractRes.ok) throw new Error(extractData?.error || "Extraction failed");
      setExtractedQuestions(Array.isArray(extractData.extractedQuestions) ? extractData.extractedQuestions : []);
      setProgress(extractData.progress || null);

      // Step 3: Cluster
      const clusterRes = await fetch("/api/pyq/cluster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: currentJobId }),
      });
      const clusterData = await clusterRes.json();
      if (!clusterRes.ok) throw new Error(clusterData?.error || "Clustering failed");
      setClusters(Array.isArray(clusterData.clusters) ? clusterData.clusters : []);
      setProgress(clusterData.progress || null);

      // Step 4: Analyze
      const analysisRes = await fetch(`/api/pyq/analysis?jobId=${encodeURIComponent(currentJobId)}`);
      const analysisData = await analysisRes.json();
      if (!analysisRes.ok) throw new Error(analysisData?.error || "Analysis failed");
      setAnalysis(analysisData.analysis || null);
      setProgress(analysisData.progress || null);

      toast.success("Analysis complete! Review your questions below.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pipeline failed");
    } finally {
      setIsLoading(false);
    }
  }

  /* ── Generate answers for selected questions ── */
  async function generateAnswers() {
    if (!jobId || selectedIds.size === 0) return;
    if (selectedIds.size > 5) { setError("Select up to 5 questions per batch."); return; }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/pyq/generate-answers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, clusterIds: Array.from(selectedIds) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "Generation failed");

      setGeneratedAnswers(Array.isArray(data.generatedAnswers) ? data.generatedAnswers : []);
      setProgress(data.progress || null);
      setSelectedIds(new Set());
      toast.success(`Generated ${data.generatedCount || 0} answers!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setIsLoading(false);
    }
  }

  async function deleteCurrentJob() {
    if (!jobId) return;
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/pyq?jobId=${encodeURIComponent(jobId)}`, { method: "DELETE" });
      if (!response.ok && response.status !== 404) throw new Error("Could not delete this past-paper job.");
      setJobId("");
      setUploadedPapers([]);
      setExtractedQuestions([]);
      setClusters([]);
      setAnalysis(null);
      setGeneratedAnswers([]);
      setSelectedIds(new Set());
      setProgress(null);
      setFiles([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete job");
    } finally { setIsLoading(false); }
  }

  /* ── Export booklet ── */
  async function exportBooklet() {
    if (!jobId) return;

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
      toast.success("Booklet downloaded!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed");
    } finally {
      setIsLoading(false);
    }
  }

  /* ── Copy answer to clipboard ── */
  function copyAnswer(text: string) {
    navigator.clipboard.writeText(text).then(() => {
      toast.success("Answer copied to clipboard!");
    });
  }

  /* ── Stepper status ── */
  function stageStatus(stageKey: string): "pending" | "active" | "done" {
    if (!progress) return "pending";
    if (progress.stage === stageKey && progress.status === "running") return "active";
    const stageOrder = STAGES.map((s) => s.key);
    const currentIndex = stageOrder.indexOf(progress.stage);
    const stageIndex = stageOrder.indexOf(stageKey);
    if (currentIndex > stageIndex || progress.stage === "completed") return "done";
    return "pending";
  }

  /* ── Filtered + sorted clusters ── */
  const filteredClusters = useMemo(() => {
    let result = [...clusters];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((c) => c.canonicalQuestion.toLowerCase().includes(q));
    }
    result.sort((a, b) => (sortBy === "frequency" ? b.frequency - a.frequency : b.averageMarks - a.averageMarks));
    return result;
  }, [clusters, searchQuery, sortBy]);

  /* ── Bulk actions ── */
  function selectAll() {
    setSelectedIds(new Set(filteredClusters.slice(0, 5).map((c) => c.id)));
  }
  function deselectAll() {
    setSelectedIds(new Set());
  }
  function selectTopRepeated() {
    setSelectedIds(new Set(filteredClusters.filter((c) => c.frequency >= 3).slice(0, 5).map((c) => c.id)));
  }
  function toggleSelection(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < 5) next.add(id);
      return next;
    });
  }
  function toggleExpand(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function toggleAnswer(id: string) {
    setOpenAnswerIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     RENDER
     ══════════════════════════════════════════════════════════════════════════ */
  return (
    <main className={styles.pageContainer}>
      {/* ── Hero ── */}
      <div className={styles.hero}>
        <h1 className={styles.heroTitle}>PYQ Hub</h1>
        <p className={styles.heroSubtitle}>
          Upload past exam papers you have permission to use, detect repeated questions and generate study booklets. Test jobs are account-scoped and temporary; they may expire after one hour or when the server restarts.
        </p>
      </div>

      {/* ── Tab Bar ── */}
      <div className={styles.tabBar}>
        <button
          className={`${styles.tabBtn} ${activeTab === "upload" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("upload")}
        >
          📋 Upload &amp; Analyze
        </button>
        <button
          className={`${styles.tabBtn} ${activeTab === "patterns" ? styles.tabBtnActive : ""}`}
          onClick={() => setActiveTab("patterns")}
        >
          📊 Pattern Insights
          {analysis && <span className={styles.tabBadge}>Live</span>}
        </button>
      </div>

      {/* ══════════ TAB 1: UPLOAD & ANALYZE ══════════ */}
      {activeTab === "upload" && (
        <>
          {/* ── Subject Input ── */}
          <section className={styles.sectionCard}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionTitleIcon}>📝</span> Subject
            </h2>
            <label className={styles.srOnly} htmlFor="pyq-subject-input">Subject name</label>
            <input
              id="pyq-subject-input"
              className={styles.subjectInput}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Enter subject name (e.g., Operating Systems, Physics, Accounting)"
            />
          </section>

          {/* ── File Upload Zone ── */}
          <section className={styles.sectionCard}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionTitleIcon}>📁</span> Upload Papers
            </h2>
            <div
              className={`${styles.dropZone} ${isDragOver ? styles.dropZoneActive : ""}`}
              onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
              }}
            >
              <div className={styles.dropZoneIcon}>📄</div>
              <div className={styles.dropZoneText}>Drag &amp; drop exam papers here, or click to browse</div>
              <div className={styles.dropZoneHint}>PDF and image files · Up to 5 papers, 4 MiB total</div>
              <input
                className={styles.dropZoneInput}
                type="file"
                multiple
                accept=".pdf,image/*"
                onChange={(e) => { if (e.target.files) addFiles(e.target.files); }}
              />
            </div>

            {jobId && <button type="button" className={styles.bulkBtn} disabled={isLoading} onClick={deleteCurrentJob}>Clear past-paper job</button>}
            {files.length > 0 && (
              <ul className={styles.fileList}>
                {files.map((file, i) => (
                  <li key={`${file.name}-${i}`} className={styles.fileItem}>
                    <span className={styles.fileItemName}>
                      📄 {file.name}
                      <span className={styles.fileItemSize}>{formatFileSize(file.size)}</span>
                    </span>
                    <button className={styles.fileRemoveBtn} onClick={() => removeFile(i)} title="Remove file">
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <button className={styles.primaryBtn} disabled={!canUpload || isLoading} onClick={uploadAndAnalyze}>
              {isLoading ? "Processing..." : "Upload & Analyze"}
            </button>
          </section>

          {/* ── Error Banner ── */}
          {error && (
            <div className={styles.errorBanner}>
              ⚠️ {error}
            </div>
          )}

          {/* ── Vertical Stepper ── */}
          {(progress || isLoading) && (
            <section className={styles.sectionCard}>
              <h2 className={styles.sectionTitle}>
                <span className={styles.sectionTitleIcon}>⚙️</span> Processing Status
              </h2>
              <div className={styles.stepper}>
                {STAGES.map((stage) => {
                  const status = stageStatus(stage.key);
                  const stepClass =
                    status === "done"
                      ? styles.stepDone
                      : status === "active"
                        ? styles.stepActive
                        : styles.stepPending;

                  return (
                    <div key={stage.key} className={`${styles.stepperItem} ${stepClass}`}>
                      <div className={styles.stepCircle}>
                        {status === "done" ? "✓" : status === "active" ? <div className={styles.stepSpinner} /> : ""}
                      </div>
                      <div className={styles.stepContent}>
                        <div className={styles.stepLabel}>{stage.label}</div>
                        <div className={styles.stepDesc}>{stage.desc}</div>
                        {status === "active" && progress && (
                          <div className={styles.stepProgressBar}>
                            <div
                              className={styles.stepProgressFill}
                              style={{ width: `${progress.progressPercent}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              {progress && (
                <p style={{ fontSize: "0.8rem", color: "var(--color-muted)", marginTop: "0.75rem" }}>
                  {progress.message} ({progress.progressPercent}%)
                </p>
              )}
            </section>
          )}

          {/* ── Question Checklist ── */}
          {clusters.length > 0 && (
            <section className={styles.sectionCard}>
              <h2 className={styles.sectionTitle}>
                <span className={styles.sectionTitleIcon}>✅</span> Consolidated Questions ({clusters.length})
              </h2>

              {/* Action bar */}
              <div className={styles.checklistHeader}>
                <input
                  className={styles.searchInput}
                  type="text"
                  placeholder="Search questions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button
                  className={`${styles.sortBtn} ${sortBy === "frequency" ? styles.sortBtnActive : ""}`}
                  onClick={() => setSortBy("frequency")}
                >
                  Sort: Frequency
                </button>
                <button
                  className={`${styles.sortBtn} ${sortBy === "marks" ? styles.sortBtnActive : ""}`}
                  onClick={() => setSortBy("marks")}
                >
                  Sort: Marks
                </button>
                <button className={styles.bulkBtn} onClick={selectAll}>Select first 5</button>
                <button className={styles.bulkBtn} onClick={selectTopRepeated}>Top repeated (up to 5)</button>
                <button className={styles.bulkBtn} onClick={deselectAll}>Deselect All</button>
              </div>

              {/* Cards */}
              <div className={styles.questionCards}>
                {filteredClusters.map((cluster) => {
                  const isSelected = selectedIds.has(cluster.id);
                  const isExpanded = expandedIds.has(cluster.id);

                  return (
                    <div
                      key={cluster.id}
                      className={`${styles.questionCard} ${isSelected ? styles.questionCardSelected : ""}`}
                      onClick={() => toggleSelection(cluster.id)}
                    >
                      <div className={`${styles.checkbox} ${isSelected ? styles.checkboxChecked : ""}`}>
                        {isSelected ? "✓" : ""}
                      </div>
                      <div className={styles.questionBody}>
                        <div className={styles.questionText}>{cluster.canonicalQuestion}</div>
                        <div className={styles.questionMeta}>
                          <span className={`${styles.badge} ${styles.badgeFrequency}`}>
                            Asked {cluster.frequency}×
                          </span>
                          <span className={`${styles.badge} ${styles.badgeMarks}`}>
                            ~{cluster.averageMarks.toFixed(0)} marks
                          </span>
                          {cluster.yearsAsked.slice(0, 4).map((year) => (
                            <span key={year} className={`${styles.badge} ${styles.badgeYear}`}>{year}</span>
                          ))}
                          {cluster.yearsAsked.length > 4 && (
                            <span className={`${styles.badge} ${styles.badgeYear}`}>
                              +{cluster.yearsAsked.length - 4}
                            </span>
                          )}
                        </div>

                        {cluster.sampleVariants && cluster.sampleVariants.length > 0 && (
                          <>
                            <button
                              className={styles.expandBtn}
                              onClick={(e) => { e.stopPropagation(); toggleExpand(cluster.id); }}
                            >
                              {isExpanded ? "▲ Hide variants" : `▼ Show ${cluster.sampleVariants.length} variant(s)`}
                            </button>
                            {isExpanded && (
                              <div className={styles.variantsList} onClick={(e) => e.stopPropagation()}>
                                {cluster.sampleVariants.map((v, i) => (
                                  <div key={i} className={styles.variantItem}>• {v}</div>
                                ))}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Sticky selection footer */}
              {selectedIds.size > 0 && (
                <div className={styles.stickyFooter}>
                  <span className={styles.footerCount}>{selectedIds.size} question(s) selected</span>
                  <button
                    className={styles.footerBtn}
                    disabled={isLoading}
                    onClick={(e) => { e.stopPropagation(); generateAnswers(); }}
                  >
                    {isLoading ? "Generating..." : "Generate Answers for Selected"}
                  </button>
                </div>
              )}
            </section>
          )}

          {/* ── Generated Answers Accordion ── */}
          {generatedAnswers.length > 0 && (
            <section className={styles.sectionCard}>
              <h2 className={styles.sectionTitle}>
                <span className={styles.sectionTitleIcon}>📖</span> Generated Answers ({generatedAnswers.length})
              </h2>
              <div className={styles.answerAccordion}>
                {generatedAnswers.map((entry) => {
                  const isOpen = openAnswerIds.has(entry.id);
                  return (
                    <div key={entry.id} className={styles.accordionItem}>
                      <button className={styles.accordionHeader} onClick={() => toggleAnswer(entry.id)}>
                        <span className={styles.accordionQuestion}>{entry.question}</span>
                        <div className={styles.accordionMeta}>
                          <span className={`${styles.badge} ${styles.badgeFrequency}`}>{entry.frequency}×</span>
                          <span className={`${styles.badge} ${styles.badgeMarks}`}>{entry.marks}m</span>
                        </div>
                        <span className={`${styles.accordionChevron} ${isOpen ? styles.accordionChevronOpen : ""}`}>
                          ▼
                        </span>
                      </button>
                      {isOpen && (
                        <div className={styles.accordionBody}>
                          <div className={styles.answerSection}>
                            <div className={styles.answerSectionLabel}>Answer</div>
                            <div className={styles.answerContent}>{entry.answer}</div>
                          </div>
                          {entry.figure && (
                            <div className={styles.answerSection}>
                              <div className={styles.answerSectionLabel}>Figure / Diagram Hint</div>
                              <div className={styles.answerHintCard}>{entry.figure}</div>
                            </div>
                          )}
                          {entry.table && (
                            <div className={styles.answerSection}>
                              <div className={styles.answerSectionLabel}>Comparison Table</div>
                              <div className={styles.answerHintCard}>{entry.table}</div>
                            </div>
                          )}
                          <button
                            className={styles.copyBtn}
                            onClick={() => copyAnswer(entry.answer)}
                          >
                            📋 Copy Answer
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Export section */}
              <div className={styles.exportSection}>
                <div className={styles.exportTitle}>📥 Export Answer Booklet</div>
                <div className={styles.exportDesc}>Download all generated answers as a formatted PDF booklet.</div>
                <button
                  className={styles.primaryBtn}
                  disabled={isLoading}
                  onClick={exportBooklet}
                  style={{ marginTop: 0 }}
                >
                  {isLoading ? "Exporting..." : "Download PDF Booklet"}
                </button>
              </div>
            </section>
          )}
        </>
      )}

      {/* ══════════ TAB 2: PATTERN INSIGHTS ══════════ */}
      {activeTab === "patterns" && (
        <div>
          {analysis ? (
            <div className={styles.insightsContainer}>
              <p className={styles.insightNote}>
                Showing live patterns from your uploaded papers for <strong>{subject || "current session"}</strong>.
              </p>

              <div className={styles.chartCard}>
                <PYQPatternViz
                  data={analysis.mostImportantTopics.map((t) => ({ name: t.topic, frequency: t.frequency }))}
                  title="Topic Appearance Frequency"
                />
              </div>

              <div className={styles.chartCard}>
                <TopicRecommendations
                  analysis={{
                    topicFrequency: analysis.mostImportantTopics.map((t) => ({
                      name: t.topic,
                      frequency: t.frequency,
                    })),
                  }}
                />
              </div>

              <div className={styles.chartCard}>
                <h3 className={styles.chartTitle}>Marks Distribution by Topic</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={analysis.mostImportantTopics.slice(0, 10)}
                    margin={{ top: 20, right: 30, left: 0, bottom: 20 }}
                  >
                    <XAxis
                      dataKey="topic"
                      tick={{ fontSize: 11, fill: "var(--color-body)" }}
                      angle={-30}
                      textAnchor="end"
                      interval={0}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 12, fill: "var(--color-body)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "var(--color-surface-card)",
                        border: "1px solid var(--color-hairline)",
                        borderRadius: "8px",
                        fontSize: "0.8rem",
                      }}
                      itemStyle={{ color: "var(--color-ink)", fontWeight: 500 }}
                    />
                    <Bar dataKey="averageMarks" fill="var(--accent-purple)" name="Avg Marks" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>📊</div>
              <h3 className={styles.emptyTitle}>No patterns yet</h3>
              <p className={styles.emptyDesc}>
                Upload your past papers and run the analysis to see topic frequency, marks distribution, and study priority insights here.
              </p>
              <button className={styles.primaryBtn} onClick={() => setActiveTab("upload")} style={{ marginTop: 0 }}>
                Go to Upload &amp; Analyze →
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
