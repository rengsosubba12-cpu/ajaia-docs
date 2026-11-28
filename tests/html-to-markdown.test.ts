import { describe, it, expect } from "vitest";
import { htmlToMarkdown } from "@/lib/html-to-markdown";

describe("HTML to Markdown Conversion", () => {
  it("should convert headings", () => {
    expect(htmlToMarkdown("<h1>Title</h1>")).toContain("# Title");
    expect(htmlToMarkdown("<h2>Subtitle</h2>")).toContain("## Subtitle");
    expect(htmlToMarkdown("<h3>Section</h3>")).toContain("### Section");
  });

  it("should convert paragraphs", () => {
    const result = htmlToMarkdown("<p>Hello world</p>");
    expect(result).toContain("Hello world");
  });

  it("should convert bold text", () => {
    const result = htmlToMarkdown("<p><strong>bold</strong></p>");
    expect(result).toContain("**bold**");
  });

  it("should convert italic text", () => {
    const result = htmlToMarkdown("<p><em>italic</em></p>");
    expect(result).toContain("*italic*");
  });

  it("should convert unordered lists", () => {
    const result = htmlToMarkdown("<ul><li>Item 1</li><li>Item 2</li></ul>");
    expect(result).toContain("- Item 1");
    expect(result).toContain("- Item 2");
  });

  it("should convert ordered lists", () => {
    const result = htmlToMarkdown("<ol><li>First</li><li>Second</li></ol>");
    expect(result).toContain("1. First");
    expect(result).toContain("2. Second");
  });

  it("should handle empty input", () => {
    expect(htmlToMarkdown("").trim()).toBe("");
  });

  it("should convert links", () => {
    const result = htmlToMarkdown(
      '<a href="https://example.com">Link</a>'
    );
    expect(result).toContain("[Link](https://example.com)");
  });
});
