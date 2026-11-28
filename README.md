# Ajaia Docs

A lightweight, production-clean **collaborative document editor** built for the AJAIA AI-Native Full Stack Developer Assignment.

---

## Overview

Ajaia Docs is a Google Docs–inspired web app supporting rich-text editing, file imports, and per-document sharing with granular permissions (Owner / Editor / Viewer). It is built on **Next.js 15 App Router**, persists data in **Supabase Postgres**, and is deployable to **Vercel** in a single step.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript) |
| Styling | Tailwind CSS 4 |
| Database | Supabase Postgres (`@supabase/supabase-js`, server-side only) |
| File parsing | `mammoth` (`.docx`), `marked` (`.md`), plain-text built-in |
| Sanitization | `sanitize-html` (server-side, strips `<script>`, `<iframe>`, event attrs) |
| Testing | Vitest |
| Deployment | Vercel + Supabase |

---

## Seeded Demo Accounts

| User ID | Display Name |
|---------|-------------|
| `u_alice` | Alice |
| `u_bob` | Bob |
| `u_carol` | Carol |

Switch between accounts using the **Demo User** switcher in the top-right corner. The active user is persisted in `localStorage`.

---

## Supported File Upload Formats

| Format | Extension | Notes |
|--------|-----------|-------|
| Plain Text | `.txt` | Converted to `<p>` paragraphs |
| Markdown | `.md` | Parsed to HTML via `marked` |
| Word Document | `.docx` | Converted via `mammoth` |

**Max file size:** 2 MB. Files larger than 2 MB or of an unsupported type will receive a `400` validation error.

---

## Local Setup

### 1. Prerequisites

- Node.js ≥ 18
- A Supabase project with the schema below applied

### 2. Clone & Install

```bash
git clone <your-repo-url>
cd ajaia-docs
npm install
```

### 3. Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase credentials:

```bash
cp .env.example .env.local
```

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

> ⚠️ Use the **Service Role Key** (not the anon key) — it is used exclusively in server-side API routes and never exposed to the browser.

### 4. Apply the Database Schema

Run the following SQL in your Supabase SQL editor:

```sql
-- Users table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role_title TEXT
);

-- Documents table
CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL DEFAULT 'Untitled',
  content_html TEXT NOT NULL DEFAULT '',
  owner_id TEXT NOT NULL REFERENCES users(id),
  source_filename TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Document shares table
CREATE TABLE IF NOT EXISTS document_shares (
  id BIGSERIAL PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id),
  permission TEXT NOT NULL CHECK (permission IN ('viewer', 'editor')),
  shared_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(document_id, user_id)
);

-- Seed demo users
INSERT INTO users (id, name, email, role_title) VALUES
  ('u_alice', 'Alice',  'alice@ajaia.dev',  'Product Manager'),
  ('u_bob',   'Bob',    'bob@ajaia.dev',    'Software Engineer'),
  ('u_carol', 'Carol',  'carol@ajaia.dev',  'Designer')
ON CONFLICT (id) DO NOTHING;
```

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Running Tests

```bash
npm test
```

Tests cover:
- HTML sanitization (XSS stripping)
- File upload validation (size, type)
- File conversion (.txt, .md)
- HTML → Markdown export
- Permission rules (Owner / Editor / Viewer / None)

---

## Vercel Deployment

1. Push your code to a GitHub/GitLab repository.
2. Import the project in [Vercel](https://vercel.com/new).
3. Add environment variables in Vercel project settings:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Deploy — Vercel auto-detects Next.js and runs `npm run build`.

---

## Features

- ✅ Rich-text editing with `contenteditable` canvas (Bold, Italic, Underline, H1/H2/H3, Lists, Clear Formatting)
- ✅ Debounced autosave (800ms) + manual Save button + live status indicator
- ✅ Inline title rename (owner only)
- ✅ File upload: `.txt`, `.md`, `.docx` (max 2 MB) → sanitized HTML document
- ✅ Export current document as `.md`
- ✅ Sidebar: **My Documents** + **Shared With Me** sections
- ✅ Share modal: grant Editor/Viewer access, revoke access
- ✅ Backend permission enforcement: 403 for no-access, 403 on PATCH for Viewer, 403 on rename/delete for Editor
- ✅ Viewer read-only banner + disabled toolbar
- ✅ Demo user switcher (Alice / Bob / Carol) persisted in localStorage
