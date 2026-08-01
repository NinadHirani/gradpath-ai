# Spec: Retrieval-Quality Benchmark Harness (Cosine vs. BM25 vs. Hybrid)

**Purpose:** Produce the actual measured numbers for the Results section of the research writeup — "does semantic retrieval beat keyword search for this system's document Q&A, and by how much."
**Type:** New, isolated research tooling. Does not touch production code, routes, or the running app.
**Risk:** Zero to the product — everything lives under a new `research/` directory and reuses existing `lib/` functions read-only (imports, no edits).

---

## 0. What this gives you when it's done

Running one command produces:
1. A results table (precision@k, recall@k, MRR for k = 3, 5, 10) for three retrieval methods: your existing cosine-similarity RAG pipeline, a new BM25 keyword baseline, and a hybrid of both.
2. A JSON file with per-question results, for error analysis (which specific questions each method got wrong).
3. An auto-generated Markdown report you can paste directly into the paper's Results section.

You still have to do Week 1 (write the 100–150 questions) — nothing can do that for you, since it requires you to actually know what the right answer is. This spec covers Week 2 and half of Week 3 (the measurement and the report generation).

---

## 1. Folder structure (new, additive only)

```
research/
  eval/
    dataset/
      documents/              ← put your 2-3 source docs here as plain .txt
        syllabus.txt
        chapter1.txt
        lecture-notes.txt
      questions.json           ← your hand-written eval set (Week 1 deliverable)
    lib/
      bm25.ts                  ← new BM25 implementation
      metrics.ts                ← precision@k / recall@k / MRR
    run-eval.ts                 ← main harness script
    results/
      .gitkeep                  ← output lands here, gitignored except .gitkeep
```

Add `research/eval/results/*.json` and `research/eval/results/*.md` (but not `.gitkeep`) to `.gitignore` — these are run outputs, not source.

---

## 2. Dataset schema — `research/eval/dataset/questions.json`

This is what you fill in during Week 1. Schema:

```json
{
  "documents": [
    { "id": "doc-syllabus", "name": "syllabus.txt", "file": "syllabus.txt" },
    { "id": "doc-ch1", "name": "chapter1.txt", "file": "chapter1.txt" }
  ],
  "questions": [
    {
      "id": "q001",
      "documentId": "doc-syllabus",
      "question": "What is the late submission penalty for assignments?",
      "expectedChunkIndices": [4, 5],
      "notes": "Answer spans the end of one paragraph into the next"
    },
    {
      "id": "q002",
      "documentId": "doc-ch1",
      "question": "What year was the theory first proposed?",
      "expectedChunkIndices": [12],
      "notes": ""
    }
  ]
}
```

**How to fill `expectedChunkIndices` without guessing:** run the harness once in `--dump-chunks` mode first (see Section 6.4) — it prints every chunk with its index and first 80 characters, so you can read through your own document's chunk boundaries and note which chunk index(es) actually contain the answer to each question you write. Do this once per document, then write your 100-150 questions against the printed chunk list.

Aim for a mix: some questions with an obvious single-chunk answer, some spanning two adjacent chunks, and a handful of "not answerable from this document" questions (`expectedChunkIndices: []`) to test whether each method correctly returns low-confidence/no results instead of confidently retrieving something wrong. That last category matters — it's exactly the kind of nuance an admissions reviewer will notice you thought about.

---

## 3. `research/eval/lib/bm25.ts` — new, self-contained BM25 implementation

No new dependency needed — BM25 is ~60 lines of straightforward math. This keeps the comparison honest (same runtime environment, no external library's tuning decisions muddying the comparison) and avoids adding a dependency for a one-time research script.

```typescript
/**
 * Minimal BM25 implementation for retrieval-quality benchmarking.
 * Standard Okapi BM25 with default k1=1.5, b=0.75 (standard literature defaults).
 * Not optimized for production scale — this is a research comparison tool only.
 */

export interface BM25Document {
  id: string;
  content: string;
  metadata: {
    documentId: string;
    documentName: string;
    chunkIndex: number;
  };
}

export interface BM25Result {
  document: BM25Document;
  score: number;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

export class BM25Index {
  private docs: BM25Document[] = [];
  private docTokens: string[][] = [];
  private docFreq: Map<string, number> = new Map();
  private avgDocLength = 0;
  private readonly k1 = 1.5;
  private readonly b = 0.75;

  index(documents: BM25Document[]): void {
    this.docs = documents;
    this.docTokens = documents.map((d) => tokenize(d.content));
    this.docFreq = new Map();

    for (const tokens of this.docTokens) {
      const seen = new Set(tokens);
      for (const term of seen) {
        this.docFreq.set(term, (this.docFreq.get(term) || 0) + 1);
      }
    }

    const totalLength = this.docTokens.reduce((sum, t) => sum + t.length, 0);
    this.avgDocLength = totalLength / (this.docTokens.length || 1);
  }

  private idf(term: string): number {
    const n = this.docs.length;
    const df = this.docFreq.get(term) || 0;
    return Math.log(1 + (n - df + 0.5) / (df + 0.5));
  }

  search(query: string, k: number): BM25Result[] {
    const queryTerms = tokenize(query);
    const scores: BM25Result[] = this.docs.map((doc, i) => {
      const tokens = this.docTokens[i];
      const docLength = tokens.length;
      const termCounts = new Map<string, number>();
      for (const t of tokens) termCounts.set(t, (termCounts.get(t) || 0) + 1);

      let score = 0;
      for (const term of queryTerms) {
        const tf = termCounts.get(term) || 0;
        if (tf === 0) continue;
        const idf = this.idf(term);
        const numerator = tf * (this.k1 + 1);
        const denominator =
          tf + this.k1 * (1 - this.b + (this.b * docLength) / this.avgDocLength);
        score += idf * (numerator / denominator);
      }

      return { document: doc, score };
    });

    return scores.sort((a, b) => b.score - a.score).slice(0, k);
  }
}
```

---

## 4. `research/eval/lib/metrics.ts` — evaluation metrics

```typescript
export interface RetrievalOutcome {
  questionId: string;
  expectedChunkIndices: number[];
  retrievedChunkIndices: number[]; // ranked, best first
}

export function precisionAtK(outcome: RetrievalOutcome, k: number): number {
  const top = outcome.retrievedChunkIndices.slice(0, k);
  if (top.length === 0) return 0;
  const hits = top.filter((idx) => outcome.expectedChunkIndices.includes(idx)).length;
  return hits / top.length;
}

export function recallAtK(outcome: RetrievalOutcome, k: number): number {
  if (outcome.expectedChunkIndices.length === 0) {
    // Unanswerable question: "recall" is defined as 1 if nothing relevant was
    // wrongly surfaced in top-k, 0 otherwise — i.e. did the method correctly
    // return nothing matching for a question this document can't answer.
    const top = outcome.retrievedChunkIndices.slice(0, k);
    return top.length === 0 ? 1 : 0;
  }
  const top = outcome.retrievedChunkIndices.slice(0, k);
  const hits = top.filter((idx) => outcome.expectedChunkIndices.includes(idx)).length;
  return hits / outcome.expectedChunkIndices.length;
}

export function reciprocalRank(outcome: RetrievalOutcome): number {
  for (let i = 0; i < outcome.retrievedChunkIndices.length; i++) {
    if (outcome.expectedChunkIndices.includes(outcome.retrievedChunkIndices[i])) {
      return 1 / (i + 1);
    }
  }
  return 0;
}

export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}
```

---

## 5. `research/eval/run-eval.ts` — main harness

This script:
1. Loads `questions.json` and the raw documents.
2. Chunks each document using the **real production chunker** (`splitByParagraphs` from `lib/text-chunker.ts`) — this matters: the whole point is testing retrieval on the exact chunks your app actually produces, not a research-only reimplementation.
3. Builds two indexes over those same chunks: (a) embeddings via the real `generateEmbeddings` from `lib/embeddings.ts` fed into an in-memory cosine search, (b) a `BM25Index` from Section 3.
4. Builds a third "hybrid" ranking: normalize both scores to 0-1 and average them per chunk.
5. Runs every question through all three, computes metrics at k=3/5/10, aggregates, and writes both a JSON results file and a Markdown report.

```typescript
// research/eval/run-eval.ts
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import { splitByParagraphs } from "../../lib/text-chunker";
import { generateEmbeddings, cosineSimilarity } from "../../lib/embeddings";
import { BM25Index, BM25Document } from "./lib/bm25";
import { precisionAtK, recallAtK, reciprocalRank, mean, RetrievalOutcome } from "./lib/metrics";

interface QuestionEntry {
  id: string;
  documentId: string;
  question: string;
  expectedChunkIndices: number[];
  notes?: string;
}

interface DatasetFile {
  documents: Array<{ id: string; name: string; file: string }>;
  questions: QuestionEntry[];
}

const DATASET_DIR = join(__dirname, "dataset");
const RESULTS_DIR = join(__dirname, "results");
const K_VALUES = [3, 5, 10];

async function main() {
  const dumpChunksOnly = process.argv.includes("--dump-chunks");

  const dataset: DatasetFile = JSON.parse(
    readFileSync(join(DATASET_DIR, "questions.json"), "utf-8")
  );

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey && !dumpChunksOnly) {
    console.error("GROQ_API_KEY not set. Export it before running the eval.");
    process.exit(1);
  }

  // 1. Chunk every document with the real production chunker
  const allChunks: BM25Document[] = [];
  for (const doc of dataset.documents) {
    const text = readFileSync(join(DATASET_DIR, "documents", doc.file), "utf-8");
    const chunks = splitByParagraphs(text, doc.id, doc.name, {
      chunkSize: 1000,
      chunkOverlap: 100,
    });
    for (const c of chunks) {
      allChunks.push({
        id: c.id,
        content: c.content,
        metadata: {
          documentId: doc.id,
          documentName: doc.name,
          chunkIndex: c.metadata.index,
        },
      });
    }
  }

  if (dumpChunksOnly) {
    for (const doc of dataset.documents) {
      console.log(`\n=== ${doc.name} (${doc.id}) ===`);
      allChunks
        .filter((c) => c.metadata.documentId === doc.id)
        .forEach((c) =>
          console.log(`[${c.metadata.chunkIndex}] ${c.content.slice(0, 80).replace(/\n/g, " ")}...`)
        );
    }
    return;
  }

  // 2. Real embeddings for every chunk (production pipeline)
  console.log(`Embedding ${allChunks.length} chunks...`);
  const embedResult = await generateEmbeddings(
    allChunks.map((c) => c.content),
    { apiKey: apiKey! }
  );
  if (!embedResult.success || !embedResult.embeddings) {
    console.error("Embedding generation failed:", embedResult.error);
    process.exit(1);
  }
  const chunkEmbeddings = embedResult.embeddings;

  // 3. Build BM25 index over the same chunks
  const bm25 = new BM25Index();
  bm25.index(allChunks);

  // 4. Run every question through all three methods
  const cosineOutcomes: RetrievalOutcome[] = [];
  const bm25Outcomes: RetrievalOutcome[] = [];
  const hybridOutcomes: RetrievalOutcome[] = [];
  const perQuestionDetail: any[] = [];

  for (const q of dataset.questions) {
    const docChunkIndices = allChunks
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => c.metadata.documentId === q.documentId);

    // --- Cosine ---
    const queryEmbedResult = await generateEmbeddings([q.question], { apiKey: apiKey! });
    const queryEmbedding = queryEmbedResult.embeddings![0];
    const cosineScored = docChunkIndices
      .map(({ c, i }) => ({
        chunkIndex: c.metadata.chunkIndex,
        score: cosineSimilarity(queryEmbedding, chunkEmbeddings[i]),
      }))
      .sort((a, b) => b.score - a.score);

    // --- BM25 ---
    const bm25Results = bm25
      .search(q.question, allChunks.length)
      .filter((r) => r.document.metadata.documentId === q.documentId);

    // --- Hybrid: normalize both to 0-1, average per chunk ---
    const cosineMax = Math.max(...cosineScored.map((r) => r.score), 1e-9);
    const bm25Max = Math.max(...bm25Results.map((r) => r.score), 1e-9);
    const hybridMap = new Map<number, number>();
    cosineScored.forEach((r) => hybridMap.set(r.chunkIndex, (r.score / cosineMax) * 0.5));
    bm25Results.forEach((r) => {
      const idx = r.document.metadata.chunkIndex;
      hybridMap.set(idx, (hybridMap.get(idx) || 0) + (r.score / bm25Max) * 0.5);
    });
    const hybridScored = [...hybridMap.entries()]
      .map(([chunkIndex, score]) => ({ chunkIndex, score }))
      .sort((a, b) => b.score - a.score);

    cosineOutcomes.push({
      questionId: q.id,
      expectedChunkIndices: q.expectedChunkIndices,
      retrievedChunkIndices: cosineScored.map((r) => r.chunkIndex),
    });
    bm25Outcomes.push({
      questionId: q.id,
      expectedChunkIndices: q.expectedChunkIndices,
      retrievedChunkIndices: bm25Results.map((r) => r.document.metadata.chunkIndex),
    });
    hybridOutcomes.push({
      questionId: q.id,
      expectedChunkIndices: q.expectedChunkIndices,
      retrievedChunkIndices: hybridScored.map((r) => r.chunkIndex),
    });

    perQuestionDetail.push({
      id: q.id,
      question: q.question,
      expected: q.expectedChunkIndices,
      cosineTop5: cosineScored.slice(0, 5).map((r) => r.chunkIndex),
      bm25Top5: bm25Results.slice(0, 5).map((r) => r.document.metadata.chunkIndex),
      hybridTop5: hybridScored.slice(0, 5).map((r) => r.chunkIndex),
    });

    console.log(`  ${q.id} done`);
  }

  // 5. Aggregate metrics
  function summarize(outcomes: RetrievalOutcome[]) {
    const summary: Record<string, { precision: number; recall: number; mrr: number }> = {};
    for (const k of K_VALUES) {
      summary[`k${k}`] = {
        precision: mean(outcomes.map((o) => precisionAtK(o, k))),
        recall: mean(outcomes.map((o) => recallAtK(o, k))),
        mrr: mean(outcomes.map((o) => reciprocalRank(o))),
      };
    }
    return summary;
  }

  const results = {
    generatedAt: new Date().toISOString(),
    questionCount: dataset.questions.length,
    chunkCount: allChunks.length,
    methods: {
      cosine: summarize(cosineOutcomes),
      bm25: summarize(bm25Outcomes),
      hybrid: summarize(hybridOutcomes),
    },
    perQuestion: perQuestionDetail,
  };

  mkdirSync(RESULTS_DIR, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  writeFileSync(join(RESULTS_DIR, `${timestamp}.json`), JSON.stringify(results, null, 2));

  // 6. Markdown report
  const md = buildMarkdownReport(results);
  writeFileSync(join(RESULTS_DIR, `${timestamp}.md`), md);
  writeFileSync(join(RESULTS_DIR, "latest.md"), md);

  console.log(`\nDone. Results written to research/eval/results/${timestamp}.{json,md}`);
  console.log(md);
}

function buildMarkdownReport(results: any): string {
  const rows: string[] = [];
  rows.push(`# Retrieval Benchmark Results\n`);
  rows.push(`Generated: ${results.generatedAt}`);
  rows.push(`Questions: ${results.questionCount} | Chunks indexed: ${results.chunkCount}\n`);
  rows.push(`| Method | k | Precision@k | Recall@k | MRR |`);
  rows.push(`|---|---|---|---|---|`);
  for (const [method, byK] of Object.entries<any>(results.methods)) {
    for (const [kLabel, m] of Object.entries<any>(byK)) {
      rows.push(
        `| ${method} | ${kLabel.replace("k", "")} | ${m.precision.toFixed(3)} | ${m.recall.toFixed(3)} | ${m.mrr.toFixed(3)} |`
      );
    }
  }
  return rows.join("\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```

---

## 6. Setup and running it

### 6.1 Add `tsx` as a dev dependency

```bash
npm install --save-dev tsx --legacy-peer-deps
```

(`tsx` runs TypeScript files directly without a build step — the simplest way to run a one-off script against your existing `lib/` code.)

### 6.2 Add a script to `package.json`

```json
"scripts": {
  "eval:retrieval": "tsx research/eval/run-eval.ts",
  "eval:retrieval:dump-chunks": "tsx research/eval/run-eval.ts --dump-chunks"
}
```

### 6.3 `.gitignore` addition

```
research/eval/results/*.json
research/eval/results/*.md
!research/eval/results/.gitkeep
```

### 6.4 Workflow

1. Drop your 2-3 source documents (plain text) into `research/eval/dataset/documents/`.
2. Create a minimal `questions.json` with just the `documents` array filled in and `questions: []`.
3. Run `npm run eval:retrieval:dump-chunks` — prints every chunk with its index so you can write accurate `expectedChunkIndices` while looking at the real chunk boundaries.
4. Write your 100-150 questions into `questions.json` using the printed chunk indices.
5. Run `npm run eval:retrieval` (needs `GROQ_API_KEY` set in your environment — same key your app already uses).
6. Read `research/eval/results/latest.md` — that table is your paper's Results section, close to verbatim.

---

## 7. What to do with the numbers (Week 3 writeup guidance)

- If cosine wins clearly on precision/recall: your paper's finding is "semantic retrieval outperforms keyword search for this document type," and you should look at the `perQuestion` detail to characterize *which kinds* of questions BM25 lost on (usually: paraphrased questions that don't share vocabulary with the source text — this is the textbook reason semantic search exists, and having your own data confirm it is a legitimate small contribution).
- If BM25 wins or ties: that's actually a more interesting result and worth reporting honestly — it would suggest your specific documents (likely dense with exact terminology — syllabi, technical chapters) favor exact term matching, and that's a real, publishable, slightly counter-intuitive finding.
- If hybrid wins: report the specific weighting (currently a flat 50/50 average) and note in Limitations that you didn't sweep the weighting — that's an honest, correctly-scoped limitation, not a gap that undermines the result.
- Either way, put the `expectedChunkIndices: []` (unanswerable) question results in their own row — a system's ability to *not* confidently retrieve something for a question it can't answer is a distinct, worth-reporting capability, and reviewers who've seen a lot of RAG papers will notice if you tested for it.

---

## 8. Explicit scope boundary

This spec does **not** touch:
- Any file under `app/` or any API route
- The production vector store, embedding cache, or chunking config used by the live app
- `lib/rag.ts`'s `retrieveContext`/`processDocument` (only imports read-only from `lib/text-chunker.ts` and `lib/embeddings.ts`, which are safe to import without side effects)

If Antigravity's diff touches anything outside `research/`, `package.json`, or `.gitignore`, that's out of scope for this task — stop and flag it rather than proceeding.
