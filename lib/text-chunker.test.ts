import { describe, expect, it } from "vitest";
import { splitIntoChunks, splitByParagraphs } from "./text-chunker";

describe("text-chunker", () => {
  const text = "This is a long text that needs to be split into chunks. It contains multiple sentences and paragraphs. Paragraph 1.\n\nParagraph 2 is here. It should be separate.";
  
  it("splits text into overlapping chunks", () => {
    const chunks = splitIntoChunks(text, "doc1", "test.txt", { chunkSize: 50, chunkOverlap: 10 });
    
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0].content.length).toBeLessThanOrEqual(50 + 10); // Roughly
    expect(chunks[0].metadata.totalChunks).toBe(chunks.length);
  });

  it("splits by paragraphs correctly", () => {
    const chunks = splitByParagraphs(text, "doc1", "test.txt", { chunkSize: 200 });
    
    expect(chunks.length).toBeGreaterThanOrEqual(1);
    expect(chunks[0].content).toContain("Paragraph 1");
  });
  
  it("handles empty text gracefully", () => {
    const chunks = splitIntoChunks("", "doc1", "test.txt");
    expect(chunks.length).toBe(0);
  });
});
