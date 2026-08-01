# Spec: Auto-Draft Eval Questions (AI-Drafted, Human-Verified)

**Builds on:** `RESEARCH_EVAL_RETRIEVAL_BENCHMARK.md` — assumes that harness is already implemented and `research/eval/dataset/documents/*.txt` already contains the real source documents.
**Purpose:** Generate a first-pass `questions.json` by having Antigravity read the *actual* document text and chunk boundaries (not previews, not guesses), then hand it to the user for a fast verification pass before it's used in the benchmark.
**Critical constraint:** The output of this task is a **draft**, not a finished dataset. It must not be wired into `npm run eval:retrieval` as final data until a human has verified it. See Section 3.

---

## 1. What Antigravity should build

A new one-off script: `research/eval/generate-draft-questions.ts`

Logic:
1. Read every document listed in `research/eval/dataset/documents/`.
2. Chunk each one using the **same production chunker** already used by the harness — `splitByParagraphs` from `lib/text-chunker.ts` — so chunk indices in the draft exactly match what `dump-chunks` and the real benchmark will use. This is important: if this script used a different chunking method, the indices would be wrong and the whole dataset invalid.
3. For each chunk, call the LLM (reuse the existing Groq call pattern already in `lib/`, e.g. the same client setup used in `lib/copilot-engine.ts` or `lib/central-intelligence.ts` — do not add a new provider) with a prompt like:

   > "Here is one chunk of a document a student might ask questions about. Write 1-2 specific, factual questions that this chunk directly and completely answers. Do not write vague or generic questions. Respond as JSON: `[{ "question": "...", "answerSnippet": "..." }]`. If this chunk is just formatting/boilerplate with no real question-worthy content (e.g. a table of contents, a page header), respond with `[]`."

   Pass the chunk's full text as context. Store `answerSnippet` — a short quote or paraphrase from the chunk showing why it answers the question — this is what the human reviewer checks against, so they don't have to re-derive the answer themselves.

4. Separately, generate 10-15 "unanswerable" candidate questions per document: prompt the LLM with the *list of chunk summaries* (not full text) and ask it to write plausible student questions that this specific document does **not** cover. Tag these with `expectedChunkIndices: []`.
5. Assemble everything into two output files:
   - `research/eval/dataset/questions.draft.json` — same schema as the final `questions.json` (see the harness spec), but every entry additionally has `"status": "unverified"` and the `answerSnippet` field.
   - `research/eval/dataset/questions-review.md` — a human-readable table for fast scanning, one row per question:

     ```markdown
     | # | Chunk | Question | Answer snippet (from source) | Verified? |
     |---|---|---|---|---|
     | q001 | 3 | What types of linked lists are covered? | "Singly Linked List, Doubly Linked list" | [ ] |
     | q002 | 5 | Which sorting algorithms are included? | "Bubble Sort, Selection Sort, Quick Sort, Merge Sort" | [ ] |
     ```

     Group rows by document, in chunk order — makes it fast to read top-to-bottom against the source instead of jumping around.

---

## 2. Add the script to `package.json`

```json
"scripts": {
  "eval:draft-questions": "tsx research/eval/generate-draft-questions.ts"
}
```

Run it after documents are in place: `GROQ_API_KEY=... npm run eval:draft-questions`

---

## 3. The verification step (this part is yours, not Antigravity's)

This is the step that keeps the dataset honest. It should take a fraction of the time writing from scratch would:

1. Open `questions-review.md`. For each row: read the `answerSnippet`, glance at whether it plausibly matches the chunk number and the question. This is a *check*, not a rewrite — you're confirming, not authoring.
2. Three outcomes per question:
   - **Correct as-is** → tick it off.
   - **Close but needs a tweak** (wrong chunk index, slightly off answer) → edit directly in `questions.draft.json`.
   - **Bad question** (vague, wrong, or the LLM hallucinated something not actually in the chunk) → delete it. Expect to delete some — that's normal and fine, it's exactly what this review step is for.
3. Once every row is checked, rename/save the file as the real `questions.json` and flip every `"status"` to `"verified"` (or just strip the field — the harness doesn't require it, it's only there to prevent you from accidentally running the benchmark against an unreviewed draft).
4. **Do not run `npm run eval:retrieval` against `questions.draft.json`.** Only run it against the verified file. If it's tempting to skip this because reviewing 100+ rows feels like a lot — it's still an hour of reading, not three hours of writing, and it's the difference between a defensible eval set and one that falls apart under the first "how was this validated?" question.

---

## 4. What to write in the paper about this

Be upfront about the method — this is a strength if disclosed, a weakness if discovered. Suggested language for your Methodology/Limitations section:

> "The evaluation question set was initially LLM-drafted from source document chunks (one to two candidate questions per chunk, plus a set of deliberately unanswerable questions), then manually reviewed and corrected by the authors before use. This reduced annotation time while keeping final ground-truth labels human-verified. [X] of [Y] LLM-drafted questions were accepted without modification, [Z] were edited, and [W] were discarded as invalid during review."

Track those three numbers (accepted / edited / discarded) while you do the review — takes no extra effort if you just keep a tally, and it's a concrete, credible methodology detail that most quickly-assembled student projects skip.

---

## 5. Scope boundary

Same as the harness spec: this only adds new files under `research/eval/` plus one `package.json` script entry. Nothing under `app/` or existing `lib/` files should be modified — the script only *imports* `splitByParagraphs` read-only, and reuses (not duplicates) whatever Groq client setup already exists in `lib/` rather than hardcoding a new API call pattern.
