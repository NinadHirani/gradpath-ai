import { randomUUID } from "crypto";
import type {
  ClusterAnalysis,
  GeneratedAnswer,
  PipelineProgress,
  PyqJob,
  PyqPipelineStage,
  PyqJobStatus,
  QuestionCluster,
  ExtractedQuestion,
  UploadedPaper,
} from "./types";
import { PYQ_MAX_OWNER_BYTES, PYQ_MAX_JOBS_PER_OWNER, PYQ_MAX_OWNERS, PYQ_JOB_TTL_MS, validPyqUserId } from "./runtime-policy";

export class PyqCapacityError extends Error {}

class PyqRuntimeStore {
  private papers = new Map<string, UploadedPaper>();
  private jobs = new Map<string, PyqJob>();

  constructor(private readonly clock: () => number) {}

  pruneExpired(): void {
    for (const [id, job] of this.jobs) {
      if (this.clock() - Date.parse(job.createdAt) >= PYQ_JOB_TTL_MS) this.deleteJob(id);
    }
  }

  get size(): number { return this.jobs.size; }

  canCreateJob(bytes: number): boolean {
    this.pruneExpired();
    const currentBytes = [...this.papers.values()].reduce((sum, paper) => sum + paper.size, 0);
    return Number.isSafeInteger(bytes) && bytes > 0 && this.jobs.size < PYQ_MAX_JOBS_PER_OWNER
      && currentBytes + bytes <= PYQ_MAX_OWNER_BYTES;
  }

  /** All papers are registered atomically with the new job, within the owner's store. */
  createJobWithPapers(subject: string, papers: UploadedPaper[]): PyqJob {
    const bytes = papers.reduce((sum, paper) => sum + paper.size, 0);
    if (!this.canCreateJob(bytes) || new Set(papers.map(p => p.id)).size !== papers.length
      || papers.some(p => this.papers.has(p.id))) throw new PyqCapacityError('Past-paper workspace is full. Delete an earlier job or wait for its expiry.');
    const job = this.createJob(subject, papers.map(p => p.id));
    for (const paper of papers) this.papers.set(paper.id, paper);
    return job;
  }

  deleteJob(jobId: string): boolean {
    const job = this.jobs.get(jobId);
    if (!job) return false;
    for (const id of job.paperIds) this.papers.delete(id);
    this.jobs.delete(jobId);
    return true;
  }

  getPapersByIds(ids: string[]): UploadedPaper[] {
    return ids
      .map((id) => this.papers.get(id))
      .filter((paper): paper is UploadedPaper => Boolean(paper));
  }

  getPaper(id: string): UploadedPaper | null {
    return this.papers.get(id) || null;
  }

  private createJob(subject: string, paperIds: string[]): PyqJob {
    const now = new Date(this.clock()).toISOString();
    const job: PyqJob = {
      id: randomUUID(),
      subject,
      paperIds,
      status: "queued",
      stage: "idle",
      progressPercent: 0,
      stageMessage: "Waiting to start",
      extractedQuestions: [],
      clusters: [],
      analysis: null,
      generatedAnswers: [],
      errors: [],
      createdAt: now,
      updatedAt: now,
    };
    this.jobs.set(job.id, job);
    return job;
  }

  getJob(jobId: string): PyqJob | null {
    this.pruneExpired();
    return this.jobs.get(jobId) || null;
  }

  updateJobProgress(jobId: string, stage: PyqPipelineStage, status: PyqJobStatus, progressPercent: number, message: string): PyqJob {
    const existing = this.jobs.get(jobId);
    if (!existing) {
      throw new Error("Job not found");
    }

    const updated: PyqJob = {
      ...existing,
      stage,
      status,
      progressPercent,
      stageMessage: message,
      updatedAt: new Date().toISOString(),
    };

    this.jobs.set(jobId, updated);
    return updated;
  }

  setExtractedQuestions(jobId: string, extractedQuestions: ExtractedQuestion[]): PyqJob {
    const existing = this.jobs.get(jobId);
    if (!existing) {
      throw new Error("Job not found");
    }

    const updated: PyqJob = {
      ...existing,
      extractedQuestions,
      clusters: [], analysis: null, generatedAnswers: [],
      updatedAt: new Date().toISOString(),
    };

    this.jobs.set(jobId, updated);
    return updated;
  }

  setClusters(jobId: string, clusters: QuestionCluster[]): PyqJob {
    const existing = this.jobs.get(jobId);
    if (!existing) {
      throw new Error("Job not found");
    }

    const updated: PyqJob = {
      ...existing,
      clusters,
      analysis: null, generatedAnswers: [],
      updatedAt: new Date().toISOString(),
    };

    this.jobs.set(jobId, updated);
    return updated;
  }

  setAnalysis(jobId: string, analysis: ClusterAnalysis): PyqJob {
    const existing = this.jobs.get(jobId);
    if (!existing) {
      throw new Error("Job not found");
    }

    const updated: PyqJob = {
      ...existing,
      analysis,
      updatedAt: new Date().toISOString(),
    };

    this.jobs.set(jobId, updated);
    return updated;
  }

  setGeneratedAnswers(jobId: string, generatedAnswers: GeneratedAnswer[]): PyqJob {
    const existing = this.jobs.get(jobId);
    if (!existing) {
      throw new Error("Job not found");
    }

    const updated: PyqJob = {
      ...existing,
      generatedAnswers: [...new Map([...existing.generatedAnswers, ...generatedAnswers].map(a => [a.clusterId, a])).values()],
      updatedAt: new Date().toISOString(),
    };

    this.jobs.set(jobId, updated);
    return updated;
  }

  addError(jobId: string, error: string): PyqJob {
    const existing = this.jobs.get(jobId);
    if (!existing) {
      throw new Error("Job not found");
    }

    const updated: PyqJob = {
      ...existing,
      errors: [...existing.errors, error],
      updatedAt: new Date().toISOString(),
    };

    this.jobs.set(jobId, updated);
    return updated;
  }

  toProgress(jobId: string): PipelineProgress {
    const job = this.jobs.get(jobId);
    if (!job) {
      throw new Error("Job not found");
    }

    return {
      stage: job.stage,
      status: job.status,
      progressPercent: job.progressPercent,
      message: job.stageMessage,
      updatedAt: job.updatedAt,
    };
  }

  createPaper(input: {
    subject: string;
    fileName: string;
    mimeType: string;
    size: number;
    base64: string;
  }): UploadedPaper {
    const yearMatch = input.fileName.match(/(20\d{2})/);
    const seasonMatch = input.fileName.match(/(winter|summer|spring|autumn|fall)/i);

    return {
      id: randomUUID(),
      subject: input.subject,
      fileName: input.fileName,
      mimeType: input.mimeType,
      size: input.size,
      uploadedAt: new Date(this.clock()).toISOString(),
      base64: input.base64,
      yearHint: yearMatch ? Number(yearMatch[1]) : undefined,
      seasonHint: seasonMatch ? seasonMatch[1] : undefined,
    };
  }
}

/** One bounded registry per process. A job ID alone never grants access. */
export function createPyqRuntimeRegistry(clock = Date.now) {
  const owners = new Map<string, PyqRuntimeStore>();
  function prune() {
    for (const [id, store] of owners) {
      store.pruneExpired();
      if (store.size === 0) owners.delete(id);
    }
  }
  return {
    getExisting(userId: string) {
      if (!validPyqUserId(userId)) return null;
      prune();
      return owners.get(userId) ?? null;
    },
    getOrCreate(userId: string) {
      if (!validPyqUserId(userId)) throw new Error('Authenticated identity required');
      prune();
      const existing = owners.get(userId);
      if (existing) return existing;
      if (owners.size >= PYQ_MAX_OWNERS) throw new PyqCapacityError('Past-paper pilot is temporarily at capacity.');
      const store = new PyqRuntimeStore(clock);
      owners.set(userId, store);
      return store;
    },
  };
}
type Registry = ReturnType<typeof createPyqRuntimeRegistry>;
const processGlobal = globalThis as typeof globalThis & { __gradpathOwnerPyqRegistry?: Registry };
const registry = processGlobal.__gradpathOwnerPyqRegistry ??= createPyqRuntimeRegistry();
export function getPyqRuntimeStore(userId: string) { return registry.getOrCreate(userId); }
export function getExistingPyqRuntimeStore(userId: string) { return registry.getExisting(userId); }
