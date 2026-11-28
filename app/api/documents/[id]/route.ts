import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { getDocumentPermission } from "@/lib/permissions";
import { sanitize } from "@/lib/sanitize";

type RouteContext = { params: Promise<{ id: string }> };

function getUserId(request: NextRequest): string {
  return request.headers.get("x-user-id") || "u_alice";
}

/**
 * GET /api/documents/[id] — Get a single document if the user has access.
 */
export async function GET(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const userId = getUserId(request);

  const { permission, document } = await getDocumentPermission(id, userId);

  if (permission === "none" || !document) {
    return NextResponse.json(
      { error: "Access denied or document not found." },
      { status: 403 }
    );
  }

  // Fetch shares for this document
  const { data: shares } = await supabase
    .from("document_shares")
    .select("user_id, permission, shared_at")
    .eq("document_id", id)
    .order("shared_at", { ascending: true });

  // Fetch user info for shares
  let shareUsers: Array<Record<string, unknown>> = [];
  if (shares && shares.length > 0) {
    const userIds = shares.map((s) => s.user_id);
    const { data: users } = await supabase
      .from("users")
      .select("id, name, email")
      .in("id", userIds);

    const userMap = new Map((users || []).map((u) => [u.id, u]));
    shareUsers = shares.map((s) => ({
      ...s,
      user: userMap.get(s.user_id) || { id: s.user_id, name: s.user_id },
    }));
  }

  // Fetch owner name
  const { data: owner } = await supabase
    .from("users")
    .select("id, name, email")
    .eq("id", document.owner_id)
    .single();

  return NextResponse.json({
    ...document,
    permission,
    owner: owner || { id: document.owner_id, name: document.owner_id },
    shares: shareUsers,
  });
}

/**
 * PATCH /api/documents/[id] — Update document content (editor+) or title (owner only).
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const userId = getUserId(request);

  const { permission, document } = await getDocumentPermission(id, userId);

  if (permission === "none" || !document) {
    return NextResponse.json(
      { error: "Access denied or document not found." },
      { status: 403 }
    );
  }

  if (permission === "viewer") {
    return NextResponse.json(
      { error: "Viewers cannot edit documents." },
      { status: 403 }
    );
  }

  const body = await request.json();
  const updates: Record<string, unknown> = {};

  // Only owner can rename
  if (body.title !== undefined) {
    if (permission !== "owner") {
      return NextResponse.json(
        { error: "Only the owner can rename a document." },
        { status: 403 }
      );
    }
    updates.title = body.title;
  }

  // Editor and owner can update content
  if (body.content_html !== undefined) {
    updates.content_html = sanitize(body.content_html);
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
  }

  updates.updated_at = new Date().toISOString();

  const { data, error } = await supabase
    .from("documents")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

/**
 * DELETE /api/documents/[id] — Delete a document (owner only).
 */
export async function DELETE(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const userId = getUserId(request);

  const { permission } = await getDocumentPermission(id, userId);

  if (permission !== "owner") {
    return NextResponse.json(
      { error: "Only the owner can delete a document." },
      { status: 403 }
    );
  }

  // Delete shares first
  await supabase.from("document_shares").delete().eq("document_id", id);

  const { error } = await supabase.from("documents").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
