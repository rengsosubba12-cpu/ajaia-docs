import { describe, it, expect } from "vitest";
import { parseFile } from "@/lib/file-parser";

describe("File Conversion", () => {
  describe("Plain Text (.txt)", () => {
    it("should convert plain text to HTML paragraphs", async () => {
      const buffer = Buffer.from("Hello World\n\nSecond paragraph");
      const result = await parseFile(buffer, "test.txt");
      expect(result.html).toContain("<p>Hello World</p>");
      expect(result.html).toContain("<p>Second paragraph</p>");
      expect(result.originalFilename).toBe("test.txt");
    });

    it("should handle single-line text", async () => {
      const buffer = Buffer.from("Just one line");
      const result = await parseFile(buffer, "single.txt");
      expect(result.html).toContain("<p>Just one line</p>");
    });

    it("should convert line breaks within paragraphs to <br>", async () => {
      const buffer = Buffer.from("Line one\nLine two");
      const result = await parseFile(buffer, "breaks.txt");
      expect(result.html).toContain("<br");
    });
  });

  describe("Markdown (.md)", () => {
    it("should convert markdown headings to HTML", async () => {
      const buffer = Buffer.from("# Heading 1\n\n## Heading 2\n\nParagraph");
      const result = await parseFile(buffer, "test.md");
      expect(result.html).toContain("<h1>");
      expect(result.html).toContain("<h2>");
      expect(result.html).toContain("<p>");
    });

    it("should convert bold and italic markdown", async () => {
      const buffer = Buffer.from("**bold** and *italic*");
      const result = await parseFile(buffer, "format.md");
      expect(result.html).toContain("<strong>bold</strong>");
      expect(result.html).toContain("<em>italic</em>");
    });

    it("should convert markdown lists", async () => {
      const buffer = Buffer.from("- Item 1\n- Item 2\n- Item 3");
      const result = await parseFile(buffer, "list.md");
      expect(result.html).toContain("<ul>");
      expect(result.html).toContain("<li>");
    });

    it("should sanitize dangerous content in markdown", async () => {
      const buffer = Buffer.from('# Title\n\n<script>alert("xss")</script>');
      const result = await parseFile(buffer, "xss.md");
      expect(result.html).not.toContain("<script");
    });
  });

  describe("Sanitization in file conversion", () => {
    it("should strip script tags from converted content", async () => {
      const buffer = Buffer.from(
        '<p>Hello</p><script>alert("xss")</script>'
      );
      const result = await parseFile(buffer, "script.txt");
      expect(result.html).not.toContain("<script");
    });
  });
});
