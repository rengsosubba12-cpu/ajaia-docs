# Submission Checklist — Ajaia Docs

## Included Deliverables

### Code
- [x] Next.js 16 App Router project (TypeScript, Tailwind CSS)
- [x] `lib/supabase.ts` — server-side Supabase client
- [x] `lib/permissions.ts` — permission resolution helper
- [x] `lib/sanitize.ts` — `sanitize-html` wrapper (strips script/iframe/event attrs)
- [x] `lib/file-parser.ts` — `.txt`, `.md`, `.docx` → sanitized HTML
- [x] `lib/html-to-markdown.ts` — HTML → Markdown export helper

### API Routes
- [x] `GET /api/users` — list all seeded users
- [x] `GET /api/documents` — list owned + shared documents
- [x] `POST /api/documents` — create new document
- [x] `POST /api/documents/upload` — upload file, parse, create document
- [x] `GET /api/documents/[id]` — fetch document (with permission + shares)
- [x] `PATCH /api/documents/[id]` — update content (editor+) or title (owner only)
- [x] `DELETE /api/documents/[id]` — delete document (owner only)
- [x] `POST /api/documents/[id]/share` — grant access (owner only)
- [x] `DELETE /api/documents/[id]/share` — revoke access (owner only)

### UI Components
- [x] `TopBar` — logo, New Doc, Upload, Demo User switcher
- [x] `Sidebar` — My Documents + Shared With Me sections with permission badges
- [x] `DocumentEditor` — contenteditable canvas, autosave, save status, rename, delete, export
- [x] `FormatToolbar` — Bold, Italic, Underline, Heading selector, Bullet/Numbered List, Clear Formatting, active state indicators
- [x] `ShareModal` — owner info, shared users with badges, add/remove sharing

### Tests (`npm test`)
- [x] `tests/sanitize.test.ts` — 8 sanitization tests
- [x] `tests/file-upload.test.ts` — 9 validation tests
- [x] `tests/file-conversion.test.ts` — 7 conversion tests
- [x] `tests/html-to-markdown.test.ts` — 8 export tests
- [x] `tests/permissions.test.ts` — 17 permission rule tests

### Documentation
- [x] `README.md` — setup, schema, local dev, testing, deployment
- [x] `ARCHITECTURE.md` — decisions, schema, trade-offs, next steps
- [x] `AI_WORKFLOW.md` — honest AI-native workflow log
- [x] `SUBMISSION.md` — this file
- [x] `VIDEO_URL.txt` — walkthrough video placeholder
- [x] `.env.example` — environment variable template
- [x] `.gitignore` — `.env.local` excluded

---

## Seeded Demo Accounts

| ID | Name | Email |
|----|------|-------|
| `u_alice` | Alice | alice@ajaia.dev |
| `u_bob` | Bob | bob@ajaia.dev |
| `u_carol` | Carol | carol@ajaia.dev |

---

## URLs

**Live Deployment URL:** `https://` _(fill in after Vercel deploy)_

**Walkthrough Video URL:** `https://` _(fill in after recording)_

**Google Drive Folder URL:** `https://` _(fill in if applicable)_
