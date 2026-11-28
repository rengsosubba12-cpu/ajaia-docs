/**
 * Lightweight HTML-to-Markdown converter for the Export .md feature.
 * Handles the common rich-text tags produced by the editor.
 */
export function htmlToMarkdown(html: string): string {
  let md = html;

  // Block-level replacements (order matters)
  md = md.replace(/<h1[^>]*>(.*?)<\/h1>/gi, (_, c) => `# ${stripTags(c)}\n\n`);
  md = md.replace(/<h2[^>]*>(.*?)<\/h2>/gi, (_, c) => `## ${stripTags(c)}\n\n`);
  md = md.replace(/<h3[^>]*>(.*?)<\/h3>/gi, (_, c) => `### ${stripTags(c)}\n\n`);
  md = md.replace(/<h4[^>]*>(.*?)<\/h4>/gi, (_, c) => `#### ${stripTags(c)}\n\n`);

  // Lists: convert <ul>/<ol> with <li>
  md = md.replace(/<ul[^>]*>([\s\S]*?)<\/ul>/gi, (_, inner) => {
    return convertListItems(inner, "- ") + "\n";
  });
  md = md.replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_, inner) => {
    let i = 0;
    return (
      inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_: string, c: string) => {
        i++;
        return `${i}. ${stripTags(c).trim()}\n`;
      }) + "\n"
    );
  });

  // Paragraphs
  md = md.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, (_, c) => `${processInline(c)}\n\n`);

  // Line breaks
  md = md.replace(/<br\s*\/?>/gi, "\n");

  // Inline formatting
  md = processInline(md);

  // Horizontal rules
  md = md.replace(/<hr\s*\/?>/gi, "\n---\n\n");

  // Blockquotes
  md = md.replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, c) => {
    return stripTags(c)
      .split("\n")
      .map((line: string) => `> ${line}`)
      .join("\n") + "\n\n";
  });

  // Code blocks
  md = md.replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/gi, (_, c) => {
    return "```\n" + decodeEntities(c) + "\n```\n\n";
  });

  // Inline code
  md = md.replace(/<code[^>]*>(.*?)<\/code>/gi, (_, c) => `\`${decodeEntities(c)}\``);

  // Links
  md = md.replace(/<a[^>]+href="([^"]*)"[^>]*>(.*?)<\/a>/gi, (_, href, text) => {
    return `[${stripTags(text)}](${href})`;
  });

  // Strip remaining tags
  md = stripTags(md);

  // Decode HTML entities
  md = decodeEntities(md);

  // Clean up excessive newlines
  md = md.replace(/\n{3,}/g, "\n\n").trim() + "\n";

  return md;
}

function processInline(html: string): string {
  let result = html;
  result = result.replace(/<(strong|b)>(.*?)<\/\1>/gi, (_, _t, c) => `**${c}**`);
  result = result.replace(/<(em|i)>(.*?)<\/\1>/gi, (_, _t, c) => `*${c}*`);
  result = result.replace(/<u>(.*?)<\/u>/gi, (_, c) => `${c}`);
  result = result.replace(/<(del|s)>(.*?)<\/\1>/gi, (_, _t, c) => `~~${c}~~`);
  return result;
}

function convertListItems(inner: string, prefix: string): string {
  return inner.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, c) => {
    return `${prefix}${stripTags(c).trim()}\n`;
  });
}

function stripTags(html: string): string {
  return html.replace(/<[^>]+>/g, "");
}

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}
