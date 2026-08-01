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
