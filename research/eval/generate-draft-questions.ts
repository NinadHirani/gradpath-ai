// research/eval/generate-draft-questions.ts
import { readFileSync, writeFileSync, readdirSync, existsSync } from "fs";
import { join, resolve } from "path";

// Load .env.local so GROQ_API_KEY is available for llmComplete
const envPath = resolve(__dirname, "../../.env.local");
if (existsSync(envPath)) {
  const envConfig = readFileSync(envPath, "utf-8");
  for (const line of envConfig.split("\n")) {
    const match = line.match(/^([^#][^=]*)=(.*)$/);
    if (match && !process.env[match[1].trim()]) {
      process.env[match[1].trim()] = match[2].trim();
    }
  }
}

import { splitByParagraphs, TextChunk } from "../../lib/text-chunker";
import { llmComplete } from "../../lib/llm-provider";

type QuestionType = "factual" | "semantic" | "paraphrased" | "structural" | "cross-chunk" | "unanswerable";
type Difficulty = "easy" | "medium" | "hard";

interface QuestionEntry {
  id: string;
  documentId: string;
  question: string;
  expectedChunkIndices: number[];
  status?: string;
  answerSnippet?: string;
  notes?: string;
  type?: QuestionType;
  difficulty?: Difficulty;
}

interface DatasetFile {
  documents: Array<{ id: string; name: string; file: string }>;
  questions: QuestionEntry[];
}

const DATASET_DIR = join(__dirname, "dataset");
const DOCUMENTS_DIR = join(DATASET_DIR, "documents");

/**
 * Generate diverse questions for a single chunk.
 * Produces 3-5 questions spanning factual, semantic, paraphrased, and structural types.
 */
async function generateQuestionsForChunk(
  chunkContent: string,
  docName: string,
  chunkIndex: number
): Promise<Array<{ question: string; answerSnippet: string; type: QuestionType; difficulty: Difficulty }>> {
  const prompt = `Here is one chunk of an academic document (Document: "${docName}", Chunk #${chunkIndex}) that a student might ask questions about:

---
${chunkContent}
---

Generate 3-5 diverse questions that this chunk directly and completely answers. You MUST include a mix of the following question types:

1. **factual** — A direct lookup question whose answer appears verbatim in the chunk (e.g., "What is the subject code?"). Difficulty: easy.
2. **semantic** — A conceptual question requiring understanding, not just keyword matching (e.g., "Which data structure uses LIFO ordering?"). Difficulty: medium.
3. **paraphrased** — A question that asks the same thing as a factual question but uses completely different vocabulary from the source text (e.g., instead of "What are the prerequisites?" ask "What prior coursework must a student complete before enrolling?"). Difficulty: medium.
4. **structural** — A question about the document's format, organization, or metadata (e.g., "How many topics are listed in Unit 2?"). Difficulty: easy or medium.

For each question, also assign a difficulty level:
- **easy**: Answer is a single phrase/number directly stated in the text.
- **medium**: Answer requires reading a full paragraph or connecting two pieces of information within the chunk.
- **hard**: Answer requires careful interpretation or synthesis of multiple details within the chunk.

Respond as a JSON object:
{"questions": [{"question": "...", "answerSnippet": "...", "type": "factual|semantic|paraphrased|structural", "difficulty": "easy|medium|hard"}]}

If this chunk is just formatting/boilerplate with no real question-worthy content (e.g., a table of contents, a page header, just numbers), respond with {"questions": []}.

IMPORTANT: Do NOT write vague or generic questions. Every question must be specific enough that only this chunk (and no other chunk in the document) answers it.`;

  try {
    const raw = await llmComplete(
      prompt,
      "You are an academic evaluation dataset creator specializing in information retrieval benchmarks. Respond ONLY with valid JSON.",
      { temperature: 0.3, jsonMode: true }
    );
    const cleaned = raw
      .replace(/^```json?\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    const parsed = JSON.parse(cleaned);
    const questions = Array.isArray(parsed) ? parsed : (parsed?.questions || []);
    // Validate and normalize each question
    return questions
      .filter((q: any) => q.question && q.question.trim())
      .map((q: any) => ({
        question: q.question.trim(),
        answerSnippet: q.answerSnippet?.trim() || "",
        type: (["factual", "semantic", "paraphrased", "structural"].includes(q.type) ? q.type : "factual") as QuestionType,
        difficulty: (["easy", "medium", "hard"].includes(q.difficulty) ? q.difficulty : "medium") as Difficulty,
      }));
  } catch (err) {
    console.warn(
      `  [Warning] Failed to generate/parse questions for chunk #${chunkIndex} of ${docName}:`,
      err instanceof Error ? err.message : String(err)
    );
    return [];
  }
}

/**
 * Generate cross-chunk questions that span adjacent chunk boundaries.
 * These test whether retrieval can handle answers that don't fit neatly in one chunk.
 */
async function generateCrossChunkQuestions(
  docName: string,
  chunks: TextChunk[]
): Promise<Array<{ question: string; answerSnippet: string; type: QuestionType; difficulty: Difficulty; chunkIndices: number[] }>> {
  if (chunks.length < 2) return [];

  // Build pairs of adjacent chunks
  const pairs: Array<{ text: string; indices: number[] }> = [];
  for (let i = 0; i < chunks.length - 1; i++) {
    pairs.push({
      text: `[Chunk #${chunks[i].metadata.index}]\n${chunks[i].content.slice(0, 400)}\n\n[Chunk #${chunks[i + 1].metadata.index}]\n${chunks[i + 1].content.slice(0, 400)}`,
      indices: [chunks[i].metadata.index, chunks[i + 1].metadata.index],
    });
  }

  // Only process up to 6 pairs to keep API calls reasonable
  const selectedPairs = pairs.slice(0, 6);

  const prompt = `Below are pairs of adjacent chunks from the document "${docName}". For each pair, write 1 question whose answer requires information from BOTH chunks (not just one).

${selectedPairs.map((p, i) => `--- Pair ${i + 1} (Chunks ${p.indices.join(" & ")}) ---\n${p.text}`).join("\n\n")}

Respond as a JSON object:
{"questions": [{"question": "...", "answerSnippet": "...", "pairIndex": 0}]}

Where pairIndex is the 0-based index of the pair this question belongs to.
If no meaningful cross-chunk question can be written for a pair, skip it.
Only write questions where the answer genuinely requires both chunks.`;

  try {
    const raw = await llmComplete(
      prompt,
      "You are an academic evaluation dataset creator specializing in information retrieval benchmarks. Respond ONLY with valid JSON.",
      { temperature: 0.3, jsonMode: true }
    );
    const cleaned = raw
      .replace(/^```json?\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    const parsed = JSON.parse(cleaned);
    const questions = Array.isArray(parsed) ? parsed : (parsed?.questions || []);
    return questions
      .filter((q: any) => q.question && q.question.trim() && q.pairIndex != null)
      .map((q: any) => ({
        question: q.question.trim(),
        answerSnippet: q.answerSnippet?.trim() || "",
        type: "cross-chunk" as QuestionType,
        difficulty: "hard" as Difficulty,
        chunkIndices: selectedPairs[q.pairIndex]?.indices || [],
      }))
      .filter((q: any) => q.chunkIndices.length === 2);
  } catch (err) {
    console.warn(
      `  [Warning] Failed to generate cross-chunk questions for ${docName}:`,
      err instanceof Error ? err.message : String(err)
    );
    return [];
  }
}

/**
 * Generate unanswerable questions — plausible student questions NOT covered by the document.
 * Increased to 15-20 per document for better negative-retrieval coverage.
 */
async function generateUnanswerableQuestions(
  docName: string,
  chunks: TextChunk[]
): Promise<Array<{ question: string; answerSnippet: string; type: QuestionType; difficulty: Difficulty }>> {
  const summaries = chunks
    .map((c) => `Chunk #${c.metadata.index}: ${c.content.slice(0, 150).replace(/\n/g, " ")}...`)
    .join("\n");
  const prompt = `Here is a summary of the contents of the document "${docName}" by chunk:

${summaries}

Write 15-20 plausible, realistic student questions that this specific document does NOT cover and cannot answer. These should:
- Sound like reasonable academic questions a student might genuinely ask
- Be specific enough that they couldn't be confused with questions the document DOES answer
- Cover a range of topics that are adjacent to but distinct from the document's content
- Include a mix of difficulties

Assign each a difficulty:
- **easy**: An obviously out-of-scope question (different subject entirely)
- **medium**: A related topic that is plausibly in-scope but isn't covered
- **hard**: A subtle question that sounds like it could be answered by the document but actually isn't

Respond as a JSON object:
{"questions": [{"question": "...", "answerSnippet": "Not covered in document", "difficulty": "easy|medium|hard"}]}`;

  try {
    const raw = await llmComplete(
      prompt,
      "You are an academic evaluation dataset creator specializing in information retrieval benchmarks. Respond ONLY with valid JSON.",
      { temperature: 0.4, jsonMode: true }
    );
    const cleaned = raw
      .replace(/^```json?\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    const parsed = JSON.parse(cleaned);
    const questions = Array.isArray(parsed) ? parsed : (parsed?.questions || []);
    return questions
      .filter((q: any) => q.question && q.question.trim())
      .map((q: any) => ({
        question: q.question.trim(),
        answerSnippet: q.answerSnippet?.trim() || "Not covered in document",
        type: "unanswerable" as QuestionType,
        difficulty: (["easy", "medium", "hard"].includes(q.difficulty) ? q.difficulty : "medium") as Difficulty,
      }));
  } catch (err) {
    console.warn(
      `  [Warning] Failed to generate unanswerable questions for ${docName}:`,
      err instanceof Error ? err.message : String(err)
    );
    return [];
  }
}

async function main() {
  if (!process.env.GROQ_API_KEY && !process.env.OPENAI_API_KEY) {
    console.error("GROQ_API_KEY or OPENAI_API_KEY not set. Export it before running the draft generator.");
    process.exit(1);
  }

  // 1. Determine documents to process
  let documents: Array<{ id: string; name: string; file: string }> = [];
  const existingQuestionsPath = join(DATASET_DIR, "questions.json");
  if (existsSync(existingQuestionsPath)) {
    try {
      const existing: DatasetFile = JSON.parse(readFileSync(existingQuestionsPath, "utf-8"));
      if (Array.isArray(existing.documents) && existing.documents.length > 0) {
        documents = existing.documents;
      }
    } catch {
      // Ignore parse error and scan folder
    }
  }

  if (documents.length === 0 && existsSync(DOCUMENTS_DIR)) {
    const files = readdirSync(DOCUMENTS_DIR).filter((f) => f.endsWith(".txt"));
    documents = files.map((f) => ({
      id: `doc-${f.replace(/\.txt$/, "").toLowerCase().replace(/[^a-z0-9-]/g, "-")}`,
      name: f,
      file: f,
    }));
  }

  if (documents.length === 0) {
    console.error(`No .txt documents found in ${DOCUMENTS_DIR}`);
    process.exit(1);
  }

  console.log(`Starting draft question generation for ${documents.length} document(s)...`);
  console.log(`Question types: factual, semantic, paraphrased, structural, cross-chunk, unanswerable`);

  const draftQuestions: QuestionEntry[] = [];
  let qCounter = 1;

  for (const doc of documents) {
    const filePath = join(DOCUMENTS_DIR, doc.file);
    if (!existsSync(filePath)) {
      console.warn(`  [Skip] Document file ${doc.file} not found at ${filePath}`);
      continue;
    }

    const text = readFileSync(filePath, "utf-8");
    const chunks = splitByParagraphs(text, doc.id, doc.name, {
      chunkSize: 1000,
      chunkOverlap: 100,
    });

    console.log(`\n=== Processing ${doc.name} (${chunks.length} chunks) ===`);

    // Generate diverse answerable questions per chunk (3-5 each)
    for (const chunk of chunks) {
      process.stdout.write(`  Chunk #${chunk.metadata.index}... `);
      const generated = await generateQuestionsForChunk(chunk.content, doc.name, chunk.metadata.index);
      console.log(`generated ${generated.length} question(s) [${generated.map(q => q.type).join(", ")}]`);

      for (const item of generated) {
        draftQuestions.push({
          id: `q${String(qCounter++).padStart(3, "0")}`,
          documentId: doc.id,
          question: item.question,
          expectedChunkIndices: [chunk.metadata.index],
          status: "unverified",
          answerSnippet: item.answerSnippet,
          type: item.type,
          difficulty: item.difficulty,
          notes: "",
        });
      }
      await new Promise((r) => setTimeout(r, 2000));
    }

    // Generate cross-chunk questions
    process.stdout.write(`  Generating cross-chunk questions... `);
    const crossChunk = await generateCrossChunkQuestions(doc.name, chunks);
    console.log(`generated ${crossChunk.length} question(s)`);
    await new Promise((r) => setTimeout(r, 2000));

    for (const item of crossChunk) {
      draftQuestions.push({
        id: `q${String(qCounter++).padStart(3, "0")}`,
        documentId: doc.id,
        question: item.question,
        expectedChunkIndices: item.chunkIndices,
        status: "unverified",
        answerSnippet: item.answerSnippet,
        type: "cross-chunk",
        difficulty: "hard",
        notes: `Spans chunks ${item.chunkIndices.join(" & ")}`,
      });
    }

    // Generate unanswerable questions (15-20 per document)
    process.stdout.write(`  Generating unanswerable questions... `);
    const unanswerable = await generateUnanswerableQuestions(doc.name, chunks);
    console.log(`generated ${unanswerable.length} question(s)`);
    await new Promise((r) => setTimeout(r, 2000));

    for (const item of unanswerable) {
      draftQuestions.push({
        id: `q${String(qCounter++).padStart(3, "0")}`,
        documentId: doc.id,
        question: item.question,
        expectedChunkIndices: [],
        status: "unverified",
        answerSnippet: item.answerSnippet,
        type: "unanswerable",
        difficulty: item.difficulty,
        notes: "Unanswerable candidate",
      });
    }
  }

  // Print summary statistics
  const typeCounts: Record<string, number> = {};
  const diffCounts: Record<string, number> = {};
  const docCounts: Record<string, number> = {};
  for (const q of draftQuestions) {
    typeCounts[q.type || "unknown"] = (typeCounts[q.type || "unknown"] || 0) + 1;
    diffCounts[q.difficulty || "unknown"] = (diffCounts[q.difficulty || "unknown"] || 0) + 1;
    docCounts[q.documentId] = (docCounts[q.documentId] || 0) + 1;
  }

  console.log(`\n=== Generation Summary ===`);
  console.log(`Total questions: ${draftQuestions.length}`);
  console.log(`By type: ${Object.entries(typeCounts).map(([k, v]) => `${k}=${v}`).join(", ")}`);
  console.log(`By difficulty: ${Object.entries(diffCounts).map(([k, v]) => `${k}=${v}`).join(", ")}`);
  console.log(`By document: ${Object.entries(docCounts).map(([k, v]) => `${k}=${v}`).join(", ")}`);

  // Assemble and save outputs
  const draftDataset: DatasetFile = {
    documents,
    questions: draftQuestions,
  };

  const draftJsonPath = join(DATASET_DIR, "questions.draft.json");
  writeFileSync(draftJsonPath, JSON.stringify(draftDataset, null, 2));
  console.log(`\nSaved draft JSON to: research/eval/dataset/questions.draft.json`);

  // Build markdown review report grouped by document and ordered by chunk index
  const mdRows: string[] = [];
  mdRows.push(`# Evaluation Questions Draft Review\n`);
  mdRows.push(`Total draft questions: ${draftQuestions.length}\n`);
  mdRows.push(`| Type | Count |`);
  mdRows.push(`|---|---|`);
  for (const [type, count] of Object.entries(typeCounts)) {
    mdRows.push(`| ${type} | ${count} |`);
  }
  mdRows.push("");
  mdRows.push(`> [!IMPORTANT]\n> Please review each question below. Verify the answer snippet against the source chunk. When done, rename \`questions.draft.json\` to \`questions.json\` and set status to \`verified\`.\n`);

  for (const doc of documents) {
    const docQuestions = draftQuestions.filter((q) => q.documentId === doc.id);
    if (docQuestions.length === 0) continue;

    mdRows.push(`## ${doc.name} (${doc.id})\n`);
    mdRows.push(`| # | Chunk | Type | Difficulty | Question | Answer snippet (from source) | Verified? |`);
    mdRows.push(`|---|---|---|---|---|---|---|`);

    // Sort: answerable by chunk index ascending, then unanswerable at the bottom
    docQuestions.sort((a, b) => {
      const aIdx = a.expectedChunkIndices.length > 0 ? Math.min(...a.expectedChunkIndices) : 999999;
      const bIdx = b.expectedChunkIndices.length > 0 ? Math.min(...b.expectedChunkIndices) : 999999;
      return aIdx - bIdx;
    });

    for (const q of docQuestions) {
      const chunkLabel = q.expectedChunkIndices.length > 0 ? q.expectedChunkIndices.join(", ") : "None";
      const snippet = q.answerSnippet ? `"${q.answerSnippet.replace(/"/g, "'").replace(/\n/g, " ")}"` : "";
      const cleanQuestion = q.question.replace(/\|/g, "\\|");
      mdRows.push(`| ${q.id} | ${chunkLabel} | ${q.type || "?"} | ${q.difficulty || "?"} | ${cleanQuestion} | ${snippet} | [ ] |`);
    }
    mdRows.push("");
  }

  const reviewMdPath = join(DATASET_DIR, "questions-review.md");
  writeFileSync(reviewMdPath, mdRows.join("\n"));
  console.log(`Saved review table to: research/eval/dataset/questions-review.md\n`);
  console.log(`Done! You can now review questions-review.md and verify the dataset.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
