import { describe, it, expect } from "vitest";
import { sanitize } from "@/lib/sanitize";

describe("HTML Sanitization", () => {
  it("should strip <script> tags", () => {
    const input = '<p>Hello</p><script>alert("xss")</script>';
    const result = sanitize(input);
    expect(result).not.toContain("<script");
    expect(result).toContain("<p>Hello</p>");
  });

  it("should strip <iframe> tags", () => {
    const input = '<p>Content</p><iframe src="https://evil.com"></iframe>';
    const result = sanitize(input);
    expect(result).not.toContain("<iframe");
    expect(result).toContain("<p>Content</p>");
  });

  it("should strip event handler attributes", () => {
    const input = '<p onclick="alert(1)">Click me</p>';
    const result = sanitize(input);
    expect(result).not.toContain("onclick");
    expect(result).toContain("<p>Click me</p>");
  });

  it("should allow safe HTML tags", () => {
    const input =
      "<h1>Title</h1><p>Hello <strong>world</strong></p><ul><li>item</li></ul>";
    const result = sanitize(input);
    expect(result).toContain("<h1>");
    expect(result).toContain("<strong>");
    expect(result).toContain("<ul>");
    expect(result).toContain("<li>");
  });

  it("should strip javascript: URLs in links", () => {
    const input = '<a href="javascript:alert(1)">link</a>';
    const result = sanitize(input);
    expect(result).not.toContain("javascript:");
  });

  it("should allow safe href attributes on links", () => {
    const input = '<a href="https://example.com">link</a>';
    const result = sanitize(input);
    expect(result).toContain('href="https://example.com"');
  });

  it("should handle empty input", () => {
    expect(sanitize("")).toBe("");
  });

  it("should strip nested dangerous tags", () => {
    const input =
      '<div><p>Safe</p><script>alert("xss")</script><iframe></iframe></div>';
    const result = sanitize(input);
    expect(result).not.toContain("<script");
    expect(result).not.toContain("<iframe");
    expect(result).toContain("<p>Safe</p>");
  });
});
