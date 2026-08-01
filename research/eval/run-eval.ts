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
  type?: string;
  difficulty?: string;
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

  const embedOptions = {
    apiKey: "", // Pass empty key so embeddings.ts bypasses Groq and uses Ollama
    baseUrl: process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434",
    model: process.env.OLLAMA_MODEL || "nomic-embed-text",
  };

  // 1. Chunk every document with the real production chunker
  const allChunks: BM25Document[] = [];
  const docChunkCounts: Record<string, number> = {};
  for (const doc of dataset.documents) {
    const text = readFileSync(join(DATASET_DIR, "documents", doc.file), "utf-8");
    const chunks = splitByParagraphs(text, doc.id, doc.name, {
      chunkSize: 1000,
      chunkOverlap: 100,
    });
    docChunkCounts[doc.id] = chunks.length;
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
      console.log(`\n=== ${doc.name} (${doc.id}) — ${docChunkCounts[doc.id]} chunks ===`);
      allChunks
        .filter((c) => c.metadata.documentId === doc.id)
        .forEach((c) =>
          console.log(`[${c.metadata.chunkIndex}] ${c.content.slice(0, 80).replace(/\n/g, " ")}...`)
        );
    }
    return;
  }

  // 2. Real embeddings for every chunk (production pipeline)
  console.log(`Embedding ${allChunks.length} chunks across ${dataset.documents.length} documents...`);
  const embedResult = await generateEmbeddings(
    allChunks.map((c) => c.content),
    embedOptions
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
  interface TaggedOutcome extends RetrievalOutcome {
    documentId: string;
    type: string;
    difficulty: string;
  }

  const cosineOutcomes: TaggedOutcome[] = [];
  const bm25Outcomes: TaggedOutcome[] = [];
  const hybridOutcomes: TaggedOutcome[] = [];
  const perQuestionDetail: any[] = [];

  for (const q of dataset.questions) {
    const docChunkIndices = allChunks
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => c.metadata.documentId === q.documentId);

    // --- Cosine ---
    const queryEmbedResult = await generateEmbeddings([q.question], embedOptions);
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

    const tags = {
      documentId: q.documentId,
      type: q.type || "unknown",
      difficulty: q.difficulty || "unknown",
    };

    cosineOutcomes.push({
      questionId: q.id,
      expectedChunkIndices: q.expectedChunkIndices,
      retrievedChunkIndices: cosineScored.map((r) => r.chunkIndex),
      ...tags,
    });
    bm25Outcomes.push({
      questionId: q.id,
      expectedChunkIndices: q.expectedChunkIndices,
      retrievedChunkIndices: bm25Results.map((r) => r.document.metadata.chunkIndex),
      ...tags,
    });
    hybridOutcomes.push({
      questionId: q.id,
      expectedChunkIndices: q.expectedChunkIndices,
      retrievedChunkIndices: hybridScored.map((r) => r.chunkIndex),
      ...tags,
    });

    perQuestionDetail.push({
      id: q.id,
      documentId: q.documentId,
      question: q.question,
      expected: q.expectedChunkIndices,
      type: q.type || "unknown",
      difficulty: q.difficulty || "unknown",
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

  // Per-document breakdown
  const documentIds = [...new Set(dataset.questions.map((q) => q.documentId))];
  const perDocument: Record<string, any> = {};
  for (const docId of documentIds) {
    const filter = (outcomes: TaggedOutcome[]) => outcomes.filter((o) => o.documentId === docId);
    perDocument[docId] = {
      questionCount: filter(cosineOutcomes).length,
      chunkCount: docChunkCounts[docId] || 0,
      methods: {
        cosine: summarize(filter(cosineOutcomes)),
        bm25: summarize(filter(bm25Outcomes)),
        hybrid: summarize(filter(hybridOutcomes)),
      },
    };
  }

  // Per-question-type breakdown
  const questionTypes = [...new Set(dataset.questions.map((q) => q.type || "unknown"))];
  const perType: Record<string, any> = {};
  for (const qType of questionTypes) {
    const filter = (outcomes: TaggedOutcome[]) => outcomes.filter((o) => o.type === qType);
    perType[qType] = {
      questionCount: filter(cosineOutcomes).length,
      methods: {
        cosine: summarize(filter(cosineOutcomes)),
        bm25: summarize(filter(bm25Outcomes)),
        hybrid: summarize(filter(hybridOutcomes)),
      },
    };
  }

  // Confusion analysis: how many questions each method ranks correctly at #1, top-3, top-5, or misses
  function confusionAnalysis(outcomes: RetrievalOutcome[]) {
    let rank1 = 0, top3 = 0, top5 = 0, missed = 0;
    for (const o of outcomes) {
      if (o.expectedChunkIndices.length === 0) continue; // skip unanswerable
      const retrieved = o.retrievedChunkIndices;
      const foundAt = retrieved.findIndex((idx) => o.expectedChunkIndices.includes(idx));
      if (foundAt === 0) rank1++;
      else if (foundAt >= 1 && foundAt < 3) top3++;
      else if (foundAt >= 3 && foundAt < 5) top5++;
      else missed++;
    }
    return { rank1, top3: rank1 + top3, top5: rank1 + top3 + top5, missed };
  }

  const answerableOnly = (outcomes: TaggedOutcome[]) =>
    outcomes.filter((o) => o.expectedChunkIndices.length > 0);

  const confusion = {
    cosine: confusionAnalysis(answerableOnly(cosineOutcomes)),
    bm25: confusionAnalysis(answerableOnly(bm25Outcomes)),
    hybrid: confusionAnalysis(answerableOnly(hybridOutcomes)),
  };

  const results = {
    generatedAt: new Date().toISOString(),
    questionCount: dataset.questions.length,
    chunkCount: allChunks.length,
    documentCount: dataset.documents.length,
    methods: {
      cosine: summarize(cosineOutcomes),
      bm25: summarize(bm25Outcomes),
      hybrid: summarize(hybridOutcomes),
    },
    perDocument,
    perType,
    confusion,
    perQuestion: perQuestionDetail,
  };

  mkdirSync(RESULTS_DIR, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  writeFileSync(join(RESULTS_DIR, `${timestamp}.json`), JSON.stringify(results, null, 2));

  // 6. Markdown report
  const md = buildMarkdownReport(results, dataset);
  writeFileSync(join(RESULTS_DIR, `${timestamp}.md`), md);
  writeFileSync(join(RESULTS_DIR, "latest.md"), md);

  console.log(`\nDone. Results written to research/eval/results/${timestamp}.{json,md}`);
  console.log(md);
}

function buildMarkdownReport(results: any, dataset: DatasetFile): string {
  const rows: string[] = [];
  rows.push(`# Retrieval Benchmark Results\n`);
  rows.push(`Generated: ${results.generatedAt}`);
  rows.push(`Documents: ${results.documentCount} | Questions: ${results.questionCount} | Chunks indexed: ${results.chunkCount}\n`);

  // --- Overall Summary ---
  rows.push(`## Overall Results\n`);
  rows.push(`| Method | k | Precision@k | Recall@k | MRR |`);
  rows.push(`|---|---|---|---|---|`);
  for (const [method, byK] of Object.entries<any>(results.methods)) {
    for (const [kLabel, m] of Object.entries<any>(byK)) {
      rows.push(
        `| ${method} | ${kLabel.replace("k", "")} | ${m.precision.toFixed(3)} | ${m.recall.toFixed(3)} | ${m.mrr.toFixed(3)} |`
      );
    }
  }
  rows.push("");

  // --- Confusion Analysis ---
  rows.push(`## Rank Analysis (Answerable Questions Only)\n`);
  rows.push(`| Method | Rank #1 | In Top 3 | In Top 5 | Missed |`);
  rows.push(`|---|---|---|---|---|`);
  for (const [method, c] of Object.entries<any>(results.confusion)) {
    rows.push(`| ${method} | ${c.rank1} | ${c.top3} | ${c.top5} | ${c.missed} |`);
  }
  rows.push("");

  // --- Per-Document Breakdown ---
  if (Object.keys(results.perDocument).length > 1) {
    rows.push(`## Per-Document Breakdown (Recall@5)\n`);
    rows.push(`| Document | Questions | Chunks | Cosine | BM25 | Hybrid |`);
    rows.push(`|---|---|---|---|---|---|`);
    for (const [docId, data] of Object.entries<any>(results.perDocument)) {
      const docName = dataset.documents.find((d) => d.id === docId)?.name || docId;
      const cosR = data.methods.cosine.k5?.recall?.toFixed(3) || "—";
      const bm25R = data.methods.bm25.k5?.recall?.toFixed(3) || "—";
      const hybR = data.methods.hybrid.k5?.recall?.toFixed(3) || "—";
      rows.push(`| ${docName} | ${data.questionCount} | ${data.chunkCount} | ${cosR} | ${bm25R} | ${hybR} |`);
    }
    rows.push("");

    // Per-document detailed tables
    for (const [docId, data] of Object.entries<any>(results.perDocument)) {
      const docName = dataset.documents.find((d) => d.id === docId)?.name || docId;
      rows.push(`### ${docName} (${data.questionCount} questions, ${data.chunkCount} chunks)\n`);
      rows.push(`| Method | k | Precision@k | Recall@k | MRR |`);
      rows.push(`|---|---|---|---|---|`);
      for (const [method, byK] of Object.entries<any>(data.methods)) {
        for (const [kLabel, m] of Object.entries<any>(byK)) {
          rows.push(
            `| ${method} | ${kLabel.replace("k", "")} | ${m.precision.toFixed(3)} | ${m.recall.toFixed(3)} | ${m.mrr.toFixed(3)} |`
          );
        }
      }
      rows.push("");
    }
  }

  // --- Per-Question-Type Breakdown ---
  if (Object.keys(results.perType).length > 1) {
    rows.push(`## Per-Question-Type Breakdown (Recall@5)\n`);
    rows.push(`| Question Type | Count | Cosine | BM25 | Hybrid |`);
    rows.push(`|---|---|---|---|---|`);
    for (const [qType, data] of Object.entries<any>(results.perType)) {
      const cosR = data.methods.cosine.k5?.recall?.toFixed(3) || "—";
      const bm25R = data.methods.bm25.k5?.recall?.toFixed(3) || "—";
      const hybR = data.methods.hybrid.k5?.recall?.toFixed(3) || "—";
      rows.push(`| ${qType} | ${data.questionCount} | ${cosR} | ${bm25R} | ${hybR} |`);
    }
    rows.push("");

    // Per-type detailed tables
    for (const [qType, data] of Object.entries<any>(results.perType)) {
      rows.push(`### ${qType} questions (n=${data.questionCount})\n`);
      rows.push(`| Method | k | Precision@k | Recall@k | MRR |`);
      rows.push(`|---|---|---|---|---|`);
      for (const [method, byK] of Object.entries<any>(data.methods)) {
        for (const [kLabel, m] of Object.entries<any>(byK)) {
          rows.push(
            `| ${method} | ${kLabel.replace("k", "")} | ${m.precision.toFixed(3)} | ${m.recall.toFixed(3)} | ${m.mrr.toFixed(3)} |`
          );
        }
      }
      rows.push("");
    }
  }

  return rows.join("\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
