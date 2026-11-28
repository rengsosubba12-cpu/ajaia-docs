# Architecture — Ajaia Docs

## What Was Prioritized and Why

### 1. Server-Side Data Access Only
All Supabase queries run exclusively in Next.js **API Route Handlers** (`app/api/**`). No Supabase client is ever sent to the browser, so the Service Role Key stays secure. This is the simplest model that satisfies the security requirement without introducing a separate backend service.

### 2. `X-User-Id` Header as Auth
Instead of a full authentication system (OAuth, JWTs, session cookies), the current user is identified by the `X-User-Id` HTTP header, defaulted to `u_alice`. The front-end attaches this header on every `fetch` call. This lets evaluators switch personas instantly with no login friction, while still exercising real permission enforcement on the backend.

### 3. `contenteditable` Rich-Text Editor
Heavy editor bundles (Tiptap, Quill, Slate) were deliberately skipped. `contenteditable` with `document.execCommand` covers all required formatting operations (bold, italic, underline, headings, lists, clear formatting) in ~150 lines with zero additional dependencies. This keeps the bundle lightweight and avoids tree-shaking complexity at build time.

### 4. Debounced Autosave (800 ms) over CRDTs / WebSockets
Real-time collaborative editing (Yjs, Liveblocks, PartyKit) requires significant infrastructure. For a single-evaluator demo the trade-off is clear: a simple debounced PATCH request gives the feel of live saving with no operational overhead. The architecture is intentionally designed so that a CRDT layer could be dropped in later by replacing the `onInput` handler and the PATCH route.

### 5. Backend HTML Sanitization on Every Write
`sanitize-html` runs on the server on every PATCH and every upload conversion. The allowlist explicitly removes `<script>`, `<iframe>`, `javascript:` hrefs, and all event-handler attributes. This means even a manually crafted API request cannot inject persistent XSS.

---

## Database Schema

```
users
  id TEXT PK
  name TEXT
  email TEXT UNIQUE
  role_title TEXT

documents
  id TEXT PK
  title TEXT
  content_html TEXT
  owner_id TEXT → users.id
  source_filename TEXT (nullable)
  created_at TIMESTAMPTZ
  updated_at TIMESTAMPTZ

document_shares
  id BIGSERIAL PK
  document_id TEXT → documents.id (CASCADE DELETE)
  user_id TEXT → users.id
  permission TEXT CHECK IN ('viewer','editor')
  shared_at TIMESTAMPTZ
  UNIQUE(document_id, user_id)
```

**Permission hierarchy enforced by the API:**

| Action | Owner | Editor | Viewer | None |
|--------|-------|--------|--------|------|
| Read document | ✅ | ✅ | ✅ | ❌ 403 |
| Edit content (`content_html`) | ✅ | ✅ | ❌ 403 | ❌ 403 |
| Rename (`title`) | ✅ | ❌ 403 | ❌ 403 | ❌ 403 |
| Delete document | ✅ | ❌ 403 | ❌ 403 | ❌ 403 |
| Manage sharing | ✅ | ❌ 403 | ❌ 403 | ❌ 403 |

---

## Intentional Trade-offs

| Decision | What Was Chosen | What Was Skipped | Why |
|----------|----------------|------------------|-----|
| Auth | `X-User-Id` header + demo switcher | Full OAuth / session auth | Faster demo UX; real auth not required by spec |
| Editor | `contenteditable` + `execCommand` | Tiptap / Slate | No bundle weight; spec only requires basic formatting |
| Real-time collaboration | Debounced autosave | CRDTs / WebSockets | No shared session infrastructure needed for single-user demo |
| File parsing | `mammoth` + `marked` | Full OOXML parser | Covers all specified formats with minimal dependencies |
| Markdown export | Custom lightweight converter | `turndown` library | One less dependency; covers editor's tag set exactly |

---

## What to Build Next (2–4 More Hours)

1. **Real Authentication** — Replace the `X-User-Id` demo header with Supabase Auth (email/password or magic link). The permission logic in `lib/permissions.ts` already reads `userId` as a string — it just needs to be populated from a verified JWT instead of a header.

2. **Real-Time Collaboration** — Integrate [Liveblocks](https://liveblocks.io) or [PartyKit](https://partykit.io) with Yjs. The `contenteditable` editor already has a clean `onInput` → `saveContent` boundary that could be replaced with a Yjs provider + awareness cursors.

3. **Document History / Version Snapshots** — Add a `document_versions` table that stores a snapshot of `content_html` on every save (or at intervals). The existing PATCH route can write to it as a side-effect.

4. **Full-Text Search** — Supabase supports `pg_trgm` / `tsvector` search. A `GET /api/documents/search?q=` route and sidebar search box would complete the product.
