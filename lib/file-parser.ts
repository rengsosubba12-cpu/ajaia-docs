import mammoth from "mammoth";
import { marked } from "marked";
import { sanitize } from "./sanitize";

export type SupportedExtension = ".txt" | ".md" | ".docx";

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

export interface ParseResult {
  html: string;
  originalFilename: string;
}

export function getSupportedExtension(
  filename: string
): SupportedExtension | null {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".txt")) return ".txt";
  if (lower.endsWith(".md")) return ".md";
  if (lower.endsWith(".docx")) return ".docx";
  return null;
}

export function validateFile(
  filename: string,
  size: number
): { valid: true } | { valid: false; error: string } {
  if (!filename || size === 0) {
    return { valid: false, error: "File is empty or missing." };
  }
  if (size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File exceeds maximum size of 2 MB (got ${(size / 1024 / 1024).toFixed(1)} MB).`,
    };
  }
  const ext = getSupportedExtension(filename);
  if (!ext) {
    return {
      valid: false,
      error: `Unsupported file type. Supported formats: .txt, .md, .docx`,
    };
  }
  return { valid: true };
}

export async function parseFile(
  buffer: Buffer,
  filename: string
): Promise<ParseResult> {
  const ext = getSupportedExtension(filename);

  let html: string;

  switch (ext) {
    case ".txt": {
      // Convert plain text to HTML paragraphs
      const text = buffer.toString("utf-8");
      html = text
        .split(/\n\n+/)
        .map((para) => `<p>${para.replace(/\n/g, "<br>")}</p>`)
        .join("");
      break;
    }
    case ".md": {
      const markdown = buffer.toString("utf-8");
      const result = marked.parse(markdown);
      html = typeof result === "string" ? result : await result;
      break;
    }
    case ".docx": {
      const result = await mammoth.convertToHtml({ buffer });
      html = result.value;
      break;
    }
    default:
      throw new Error(`Unsupported file type: ${filename}`);
  }

  // Sanitize the output HTML
  html = sanitize(html);

  return { html, originalFilename: filename };
}
