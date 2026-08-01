import { describe, it, expect } from "vitest";
import { validateFile, processDocumentFile } from "./document-processor";

describe("document-processor", () => {
  describe("validateFile", () => {
    it("returns error if no file provided", async () => {
      const result = await validateFile(null as unknown as File);
      expect(result.valid).toBe(false);
      expect(result.error).toContain("No file provided");
    });

    it("returns error if file exceeds MAX_FILE_SIZE (10MB)", async () => {
      const largeFile = {
        name: "test.txt",
        type: "text/plain",
        size: 15 * 1024 * 1024,
      } as File;
      const result = await validateFile(largeFile);
      expect(result.valid).toBe(false);
      expect(result.error).toContain("File too large");
    });

    it("returns error for unsupported file type", async () => {
      const unsupportedFile = {
        name: "test.exe",
        type: "application/x-msdownload",
        size: 1024,
      } as File;
      const result = await validateFile(unsupportedFile);
      expect(result.valid).toBe(false);
      expect(result.error).toContain("Unsupported file type");
    });

    it("validates plaintext files without magic byte checks", async () => {
      const txtFile = {
        name: "notes.txt",
        type: "text/plain",
        size: 100,
        slice: () => new Blob(["Hello world"]).arrayBuffer(),
      } as unknown as File;
      const result = await validateFile(txtFile);
      expect(result.valid).toBe(true);
    });

    it("validates magic bytes for PDF files", async () => {
      // Create fake PDF blob with %PDF magic bytes (0x25, 0x50, 0x44, 0x46)
      const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
      const pdfFile = {
        name: "document.pdf",
        type: "application/pdf",
        size: pdfBytes.length,
        slice: (start: number, end: number) => ({
          arrayBuffer: async () => pdfBytes.slice(start, end).buffer,
        }),
      } as unknown as File;

      const result = await validateFile(pdfFile);
      expect(result.valid).toBe(true);
    });

    it("rejects PDF files with invalid magic bytes (MIME spoofing)", async () => {
      const fakePdfBytes = new Uint8Array([0x00, 0x01, 0x02, 0x03]);
      const spoofedFile = {
        name: "malicious.pdf",
        type: "application/pdf",
        size: fakePdfBytes.length,
        slice: (start: number, end: number) => ({
          arrayBuffer: async () => fakePdfBytes.slice(start, end).buffer,
        }),
      } as unknown as File;

      const result = await validateFile(spoofedFile);
      expect(result.valid).toBe(false);
      expect(result.error).toContain("File content does not match its declared type");
    });
  });

  describe("processDocumentFile", () => {
    it("successfully extracts text from plain text files", async () => {
      const content = new TextEncoder().encode("This is a sample document content with enough characters.").buffer;
      const result = await processDocumentFile("doc-1", "test.txt", content, "text/plain");
      
      expect("error" in result).toBe(false);
      if (!("error" in result)) {
        expect(result.id).toBe("doc-1");
        expect(result.name).toBe("test.txt");
        expect(result.content).toBe("This is a sample document content with enough characters.");
      }
    });

    it("returns error if extracted text is too short (< 10 chars)", async () => {
      const content = new TextEncoder().encode("short").buffer;
      const result = await processDocumentFile("doc-2", "short.txt", content, "text/plain");
      
      expect("error" in result).toBe(true);
      if ("error" in result) {
        expect(result.error).toContain("Document appears to be empty or contains no extractable text");
      }
    });
  });
});
