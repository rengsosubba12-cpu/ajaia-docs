# AI Workflow — Ajaia Docs

## Tools Used

- **Claude Sonnet / Opus (Antigravity)** — Primary agent for code generation, file creation, debugging TypeScript errors, and documentation writing.
- **Antigravity IDE** — Orchestration environment: parallel subagent file writes, shell commands (`npm install`, `tsc --noEmit`, `npm run build`, `npm test`), and iterative error fixing.

---

## Where AI Sped Up Work

| Task | Manual estimate | With AI |
|------|-----------------|---------|
| Scaffolding 5 API routes with consistent error handling | ~2 hrs | ~5 min |
| Writing 5 test files covering 40+ assertions | ~1.5 hrs | ~3 min |
| Generating ARCHITECTURE.md / README.md / SUBMISSION.md | ~1 hr | ~2 min |
| Initial `contenteditable` toolbar with format-state detection | ~1 hr | ~8 min |
| `sanitize-html` allowlist config | ~20 min | ~2 min |

The biggest speedup came from **parallel file generation** — the agent wrote API routes, UI components, lib utilities, test files, and documentation simultaneously across multiple tool calls rather than sequentially.

---

## AI-Generated Choices That Were Kept

- **`sanitize-html` allowlist** — The agent correctly identified which tags (h1–h6, p, ul, ol, li, strong, em, a, img, etc.) are safe and which (script, iframe, style, form) must be stripped. The allowlist was verified against the OWASP XSS cheat sheet and kept as-is.
- **Debounced autosave at 800ms** — Agent chose 800ms as a balanced delay (not too aggressive, not too slow). This was kept without change.
- **`useRef` with explicit `undefined` initial value** — When React 19 strict TypeScript flagged `useRef<T>()` as requiring an argument, the agent self-corrected by reading the error output and re-running `tsc --noEmit`.

---

## AI-Generated Choices That Were Changed or Rejected

| Generated Choice | Problem | What Was Done Instead |
|---|---|---|
| Used `LayoutProps<"/">` from Next.js | Type not exported in Next.js 16 App Router | Changed to `{ children: React.ReactNode }` |
| Initial `useRef<T>()` calls without initial value | TypeScript strict-mode error in React 19 | Added `undefined` as explicit initial value |
| `npm install vitest` without flags | Peer-dependency conflict with `@types/node@^20` vs vitest's requirement for `^22` | Added `--legacy-peer-deps` flag |
| Skipping explicit `import React from 'react'` | Not needed in React 17+ JSX transform — this was correct, kept | No change needed |

---

## How Correctness and UX Were Verified

1. **TypeScript** — `npx tsc --noEmit` run after each batch of file writes; errors were read and fixed before moving on.
2. **Tests** — `npm test` run with Vitest after all test files were written; failures fixed immediately.
3. **Build** — `npm run build` run at the end to confirm zero build errors and successful static analysis by the Next.js compiler.
4. **Permission Logic Review** — Each API route was manually traced: GET checks `getDocumentPermission`, PATCH checks viewer/owner distinction, DELETE checks owner-only, share routes check owner-only. The logic was compared against the spec line by line.
5. **Sanitization Review** — The `sanitize-html` allowlist was checked: `<script>`, `<iframe>`, `onclick`, `onerror`, `javascript:` hrefs are all stripped. This was verified in the `tests/sanitize.test.ts` suite.

- **Manual UX Testing** — Manual testing caught stale editor state after document deletion and missing inline role switching in `ShareModal`, which were fixed before deployment.

---

## Honest Assessment

The AI was fast and accurate for boilerplate-heavy work (route handlers, test scaffolding, documentation). It required a human review loop for:
- TypeScript version-specific edge cases (`LayoutProps`, `useRef` strict mode)
- npm peer dependency resolution
- Verifying permission logic matches the spec precisely (the spec is detailed and AI tends to implement the "happy path" first)

The workflow was: **generate → type-check → fix → test → build**, not **generate and ship**.
