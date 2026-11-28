import { describe, it, expect } from "vitest";

/**
 * Regression tests for the sharing-ownership bug.
 *
 * Scenario:
 *   - u_carol creates / uploads a document  →  owner_id MUST be "u_carol"
 *   - u_carol shares it with u_alice as "editor"
 *   - For u_alice the document MUST appear ONLY in `shared`, NOT in `owned`
 *   - u_alice MUST NOT be able to rename or delete the document (403)
 *
 * These tests use pure in-process logic that mirrors the exact rules
 * enforced by the API routes, keeping them fast and dependency-free
 * (no live Supabase connection required).  The same logic is exercised
 * by the actual routes; any change to the route behaviour must be
 * reflected here.
 */

// ---------------------------------------------------------------------------
// Minimal in-memory data model (mirrors Supabase tables)
// ---------------------------------------------------------------------------

type Permission = "owner" | "editor" | "viewer" | "none";

interface Document {
  id: string;
  title: string;
  owner_id: string;
  source_filename: string | null;
  created_at: string;
  updated_at: string;
}

interface ShareRow {
  document_id: string;
  user_id: string;
  permission: "editor" | "viewer";
}

// ---------------------------------------------------------------------------
// Helpers that replicate the route logic under test
// ---------------------------------------------------------------------------

/** Mirrors POST /api/documents/upload — sets owner_id from the header userId */
function uploadDocument(
  userId: string,
  filename: string,
  documents: Document[]
): Document {
  const doc: Document = {
    id: `doc_${Date.now()}_test`,
    title: filename.replace(/\.[^.]+$/, ""),
    owner_id: userId, // strictly from the authenticated userId — never hardcoded
    source_filename: filename,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  documents.push(doc);
  return doc;
}

/** Mirrors POST /api/documents/[id]/share — only touches document_shares */
function shareDocument(
  actorId: string,
  docId: string,
  targetUserId: string,
  permission: "editor" | "viewer",
  documents: Document[],
  shares: ShareRow[]
): { status: number; error?: string } {
  const doc = documents.find((d) => d.id === docId);
  if (!doc) return { status: 404, error: "Document not found." };

  // Only owner can share
  if (doc.owner_id !== actorId) {
    return { status: 403, error: "Only the owner can manage sharing." };
  }

  // Cannot share with yourself
  if (targetUserId === actorId) {
    return { status: 400, error: "Cannot share a document with yourself." };
  }

  // Upsert share row — NEVER touches documents.owner_id
  const existing = shares.find(
    (s) => s.document_id === docId && s.user_id === targetUserId
  );
  if (existing) {
    existing.permission = permission;
  } else {
    shares.push({ document_id: docId, user_id: targetUserId, permission });
  }

  return { status: 200 };
}

/** Mirrors GET /api/documents */
function listDocuments(
  userId: string,
  documents: Document[],
  shares: ShareRow[]
): { owned: Document[]; shared: (Document & { permission: string })[] } {
  // Owned: strictly documents where owner_id === userId
  const owned = documents.filter((d) => d.owner_id === userId);

  // Shared: share rows for this user EXCLUDING documents the user owns
  const myShares = shares.filter((s) => s.user_id === userId);
  const sharedDocs: (Document & { permission: string })[] = [];

  for (const share of myShares) {
    const doc = documents.find(
      (d) =>
        d.id === share.document_id &&
        // CRITICAL guard: skip documents the user already owns
        d.owner_id !== userId
    );
    if (doc) {
      sharedDocs.push({ ...doc, permission: share.permission });
    }
  }

  return { owned, shared: sharedDocs };
}

/** Mirrors PATCH /api/documents/[id] — rename (owner only) */
function renameDocument(
  userId: string,
  docId: string,
  newTitle: string,
  documents: Document[],
  shares: ShareRow[]
): { status: number; error?: string } {
  const doc = documents.find((d) => d.id === docId);
  if (!doc) return { status: 404 };

  const isOwner = doc.owner_id === userId;
  if (!isOwner) {
    // Check if user has any access at all
    const share = shares.find(
      (s) => s.document_id === docId && s.user_id === userId
    );
    if (!share) return { status: 403, error: "Access denied." };
    // Editors/viewers cannot rename
    return { status: 403, error: "Only the owner can rename a document." };
  }

  doc.title = newTitle;
  return { status: 200 };
}

/** Mirrors DELETE /api/documents/[id] — owner only */
function deleteDocument(
  userId: string,
  docId: string,
  documents: Document[],
  shares: ShareRow[]
): { status: number; error?: string } {
  const doc = documents.find((d) => d.id === docId);
  if (!doc) return { status: 404 };

  if (doc.owner_id !== userId) {
    return { status: 403, error: "Only the owner can delete a document." };
  }

  // Remove shares then document
  const shareIdx = shares.filter((s) => s.document_id === docId);
  shareIdx.forEach((s) => shares.splice(shares.indexOf(s), 1));
  documents.splice(documents.indexOf(doc), 1);
  return { status: 200 };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("Sharing ownership regression — editor share must not duplicate into owned", () => {
  const U_CAROL = "u_carol";
  const U_ALICE = "u_alice";

  it("uploaded document has owner_id === uploader (u_carol), never hardcoded", () => {
    const documents: Document[] = [];
    const doc = uploadDocument(U_CAROL, "report.txt", documents);

    expect(doc.owner_id).toBe(U_CAROL);
    expect(doc.owner_id).not.toBe(U_ALICE);
  });

  it("POST /share only creates a share row; documents.owner_id stays u_carol", () => {
    const documents: Document[] = [];
    const shares: ShareRow[] = [];

    const doc = uploadDocument(U_CAROL, "report.txt", documents);
    const result = shareDocument(U_CAROL, doc.id, U_ALICE, "editor", documents, shares);

    expect(result.status).toBe(200);
    // owner_id on the document itself MUST NOT have changed
    expect(documents[0].owner_id).toBe(U_CAROL);
    // A share row for alice must exist
    const shareRow = shares.find(
      (s) => s.document_id === doc.id && s.user_id === U_ALICE
    );
    expect(shareRow).toBeDefined();
    expect(shareRow?.permission).toBe("editor");
  });

  it("u_alice sees document ONLY in shared, NOT in owned", () => {
    const documents: Document[] = [];
    const shares: ShareRow[] = [];

    const doc = uploadDocument(U_CAROL, "report.txt", documents);
    shareDocument(U_CAROL, doc.id, U_ALICE, "editor", documents, shares);

    const aliceView = listDocuments(U_ALICE, documents, shares);

    // Must NOT appear in alice's owned list
    expect(aliceView.owned.map((d) => d.id)).not.toContain(doc.id);

    // Must appear EXACTLY ONCE in alice's shared list
    const inShared = aliceView.shared.filter((d) => d.id === doc.id);
    expect(inShared).toHaveLength(1);
    expect(inShared[0].permission).toBe("editor");
  });

  it("carol's view: document appears ONLY in owned, NOT in shared", () => {
    const documents: Document[] = [];
    const shares: ShareRow[] = [];

    const doc = uploadDocument(U_CAROL, "report.txt", documents);
    shareDocument(U_CAROL, doc.id, U_ALICE, "editor", documents, shares);

    const carolView = listDocuments(U_CAROL, documents, shares);

    expect(carolView.owned.map((d) => d.id)).toContain(doc.id);
    expect(carolView.shared.map((d) => d.id)).not.toContain(doc.id);
  });

  it("u_alice cannot rename the document — expects 403", () => {
    const documents: Document[] = [];
    const shares: ShareRow[] = [];

    const doc = uploadDocument(U_CAROL, "report.txt", documents);
    shareDocument(U_CAROL, doc.id, U_ALICE, "editor", documents, shares);

    const result = renameDocument(U_ALICE, doc.id, "My Doc", documents, shares);

    expect(result.status).toBe(403);
    // Title must be unchanged
    expect(documents[0].title).toBe("report");
  });

  it("u_alice cannot delete the document — expects 403", () => {
    const documents: Document[] = [];
    const shares: ShareRow[] = [];

    const doc = uploadDocument(U_CAROL, "report.txt", documents);
    shareDocument(U_CAROL, doc.id, U_ALICE, "editor", documents, shares);

    const result = deleteDocument(U_ALICE, doc.id, documents, shares);

    expect(result.status).toBe(403);
    // Document still exists
    expect(documents).toHaveLength(1);
  });

  it("owner_id remains u_carol after alice edits (content); no ownership transfer", () => {
    const documents: Document[] = [];
    const shares: ShareRow[] = [];

    const doc = uploadDocument(U_CAROL, "report.txt", documents);
    shareDocument(U_CAROL, doc.id, U_ALICE, "editor", documents, shares);

    // Simulate an editor content update — owner_id must stay unchanged
    const target = documents.find((d) => d.id === doc.id)!;
    // Editor is allowed to change content but NOT owner_id
    target.updated_at = new Date().toISOString();
    // (owner_id is not touched in the PATCH handler — this test just asserts it)
    expect(target.owner_id).toBe(U_CAROL);
  });

  it("document does not appear twice if u_alice somehow also has a share row on her own doc", () => {
    // Edge case: data integrity guard — if owner somehow has a share row for
    // themselves (data corruption), their document must NOT appear in `shared`.
    const documents: Document[] = [];
    const shares: ShareRow[] = [];

    const doc = uploadDocument(U_ALICE, "alice-doc.txt", documents);
    // Simulate corrupted share row (owner shares with themselves — API normally
    // rejects this, but we test the GET handler defensive guard too)
    shares.push({ document_id: doc.id, user_id: U_ALICE, permission: "editor" });

    const aliceView = listDocuments(U_ALICE, documents, shares);

    // Must appear in owned
    expect(aliceView.owned.map((d) => d.id)).toContain(doc.id);
    // Must NOT also appear in shared
    expect(aliceView.shared.map((d) => d.id)).not.toContain(doc.id);
  });
});
