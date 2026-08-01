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
