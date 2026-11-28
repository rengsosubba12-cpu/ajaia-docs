# AI-Native Workflow Note — Ajaia Docs

## 1. AI Tools Used
- **Antigravity IDE (Claude Sonnet / Opus)**: Primary coding agent for scaffolding the Next.js App Router structure, Supabase API routes, React components, Vitest suites, and documentation.
- **Gemini**: Used as a thought partner for scope/tradeoff planning, Supabase Postgres schema design, Vercel deployment troubleshooting, and crafting structured implementation prompts.

---

## 2. Where AI Materially Sped Up Work
- **Full-Stack Scaffolding**: Generated the 5 API route handlers, Supabase client, HTML sanitizer, and `mammoth` `.docx` parser in minutes rather than ~2 hours of boilerplate.
- **Automated Test Suite**: Rapidly scaffolded 61 unit/integration tests across 5 Vitest files covering sanitization, file parsing, and Owner/Editor/Viewer permission rules.
- **UI & Rich-Text Wiring**: Built the initial `contenteditable` formatting toolbar, active state detection, and debounced autosave (800ms) quickly so I could spend time testing real user flows.

---

## 3. What AI-Generated Output I Changed, Caught, or Rejected
AI was strong on happy-path boilerplate, but manual testing and deployment caught several real issues I had to override or direct fixes for:

1. **Uploaded Document Ownership & Sidebar Bug (Critical Catch)**:
   - *What happened*: When Carol uploaded a file and shared it with Alice as an `editor`, the document appeared in **both** Alice's *My Documents* and *Shared With Me* lists.
   - *Fix*: Directed a strict audit across `POST /api/documents/upload`, `GET /api/documents`, and `Sidebar.tsx` so ownership is strictly tied to `owner_id === currentUserId`, and added an automated regression test for this exact flow.
2. **Stale Editor State After Deletion + Missing Home Navigation**:
   - *What happened*: Deleting an open document removed it from the sidebar, but left the deleted document visible in the main editor.
   - *Fix*: Cleared `activeDoc` on delete to return to the Welcome screen and made the brand header clickable to return Home.
3. **Share Modal Role-Upgrade Friction**:
   - *What happened*: The AI initially rendered `Viewer`/`Editor` as static badges, forcing users to remove and re-add someone just to change their role.
   - *Fix*: Replaced the static pill with an inline `<select>` dropdown (`Editor` / `Viewer`) that updates permissions in place.
4. **Build, TypeScript & Deployment Fixes**:
   - Rejected Next.js 16 `LayoutProps<"/">` in favor of `{ children: React.ReactNode }`, fixed React 19 strict `useRef<T>(undefined)` types, made `lib/supabase.ts` lazy so `next build` doesn't fail during static analysis, and added `.npmrc` (`legacy-peer-deps=true`) to resolve a `vitest` / `@types/node` peer conflict on Vercel.
   - Diagnosed and fixed live Supabase integration issues (`SUPABASE_URL` base path without `/rest/v1/` and Postgres `GRANT` permissions for API roles).

---

## 4. How I Verified Correctness, UX Quality, and Reliability
1. **Type-Checking & Build**: Ran `npx tsc --noEmit` (zero errors) and `npm run build` after every major change.
2. **Automated Tests**: Ran `npm test` (`vitest run`) — all tests passing across sanitization (`<script>`, `<iframe>`, `javascript:` hrefs), file upload validation (`.txt`, `.md`, `.docx`, 2 MB cap), and permission enforcement (`403` on unauthorized edits/renames).
3. **End-to-End Manual Testing (Local + Live Vercel)**: Tested every flow in the browser across all 3 seeded accounts (`Alice`, `Bob`, `Carol`)—creating, formatting, refreshing (`F5`) for persistence, uploading files, sharing, and switching roles—both on `localhost:3000` and on the live Vercel deployment in an Incognito window.