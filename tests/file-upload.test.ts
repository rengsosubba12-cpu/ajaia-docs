import { describe, it, expect } from "vitest";
import { validateFile, getSupportedExtension } from "@/lib/file-parser";

describe("File Upload Validation", () => {
  describe("getSupportedExtension", () => {
    it("should recognize .txt files", () => {
      expect(getSupportedExtension("document.txt")).toBe(".txt");
    });

    it("should recognize .md files", () => {
      expect(getSupportedExtension("README.md")).toBe(".md");
    });

    it("should recognize .docx files", () => {
      expect(getSupportedExtension("report.docx")).toBe(".docx");
    });

    it("should return null for unsupported extensions", () => {
      expect(getSupportedExtension("image.png")).toBeNull();
      expect(getSupportedExtension("script.js")).toBeNull();
      expect(getSupportedExtension("archive.zip")).toBeNull();
    });

    it("should be case-insensitive", () => {
      expect(getSupportedExtension("FILE.TXT")).toBe(".txt");
      expect(getSupportedExtension("README.MD")).toBe(".md");
      expect(getSupportedExtension("Report.DOCX")).toBe(".docx");
    });
  });

  describe("validateFile", () => {
    it("should accept valid .txt file within size limit", () => {
      const result = validateFile("notes.txt", 1000);
      expect(result.valid).toBe(true);
    });

    it("should accept valid .md file within size limit", () => {
      const result = validateFile("readme.md", 500);
      expect(result.valid).toBe(true);
    });

    it("should accept valid .docx file within size limit", () => {
      const result = validateFile("report.docx", 1024 * 1024);
      expect(result.valid).toBe(true);
    });

    it("should reject empty files", () => {
      const result = validateFile("empty.txt", 0);
      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.error).toContain("empty");
      }
    });

    it("should reject files without name", () => {
      const result = validateFile("", 100);
      expect(result.valid).toBe(false);
    });

    it("should reject files exceeding 2 MB", () => {
      const result = validateFile("big.txt", 3 * 1024 * 1024);
      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.error).toContain("2 MB");
      }
    });

    it("should reject unsupported file types", () => {
      const result = validateFile("photo.png", 1000);
      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.error).toContain("Unsupported");
      }
    });

    it("should accept file at exactly 2 MB", () => {
      const result = validateFile("exact.txt", 2 * 1024 * 1024);
      expect(result.valid).toBe(true);
    });

    it("should reject file just over 2 MB", () => {
      const result = validateFile("over.txt", 2 * 1024 * 1024 + 1);
      expect(result.valid).toBe(false);
    });
  });
});
