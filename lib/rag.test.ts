import { describe, it, expect, vi, beforeEach } from "vitest";
import { processDocument, retrieveContext } from "./rag";
import * as embeddings from "./embeddings";
import * as vectorStore from "./vector-store";

vi.mock("./embeddings", () => ({
  generateEmbeddings: vi.fn(),
}));

vi.mock("./vector-store", () => ({
  initVectorStore: vi.fn(),
  getVectorStore: vi.fn(),
}));

vi.mock("./supabase", () => ({
  supabaseAdmin: {},
  supabase: {},
}));

describe("rag module - user-scoped retrieval", () => {
  let mockStore: {
    add: ReturnType<typeof vi.fn>;
    search: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockStore = {
      add: vi.fn().mockResolvedValue(true),
      search: vi.fn().mockResolvedValue([]),
    };
    vi.spyOn(vectorStore, "getVectorStore").mockReturnValue(mockStore as any);
  });

  describe("processDocument", () => {
    it("stores chunks with userId metadata when userId is provided", async () => {
      vi.spyOn(embeddings, "generateEmbeddings").mockResolvedValue({
        success: true,
        embeddings: [[0.1, 0.2, 0.3]],
      });

      const text = "This is paragraph one of the test document.";
      const result = await processDocument("doc-1", "test.pdf", text, "api-key", {}, "user-123");

      expect(result.success).toBe(true);
      expect(mockStore.add).toHaveBeenCalledTimes(1);
      const addedChunks = mockStore.add.mock.calls[0][0];
      expect(addedChunks.length).toBe(1);
      expect(addedChunks[0].metadata.userId).toBe("user-123");
      expect(addedChunks[0].metadata.documentId).toBe("doc-1");
    });
  });

  describe("retrieveContext", () => {
    it("passes userId filter to vectorStore.search when userId is provided", async () => {
      mockStore.search.mockResolvedValue([
        {
          id: "chunk-1",
          score: 0.85,
          chunk: {
            id: "chunk-1",
            content: "Retrieved chunk content here.",
            metadata: { documentName: "test.pdf", chunkIndex: 0, userId: "user-123" },
          },
        },
      ]);

      const result = await retrieveContext("query text", [0.1, 0.2], "api-key", { retrievalK: 5 }, "user-123");

      expect(mockStore.search).toHaveBeenCalledWith([0.1, 0.2], {
        k: 5,
        filter: { userId: "user-123" },
      });
      expect(result.context).toContain("Retrieved chunk content here.");
      expect(result.sources.length).toBe(1);
      expect(result.sources[0].documentName).toBe("test.pdf");
    });

    it("does not pass filter if userId is undefined", async () => {
      mockStore.search.mockResolvedValue([]);
      await retrieveContext("query text", [0.1, 0.2], "api-key", { retrievalK: 5 });

      expect(mockStore.search).toHaveBeenCalledWith([0.1, 0.2], {
        k: 5,
        filter: undefined,
      });
    });
  });
});
