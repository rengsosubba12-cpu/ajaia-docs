import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

function getUserId(request: NextRequest): string {
  // Always use the authenticated user id from the header.
  // The fallback is only for local dev convenience and must NEVER be
  // treated as an authoritative owner – in production the header is
  // always present (set by the auth middleware).
  return request.headers.get("x-user-id") || "u_alice";
}

/**
 * GET /api/documents — List documents owned by or shared with the current user.
 */
export async function GET(request: NextRequest) {
  const userId = getUserId(request);

  // Get owned documents
  const { data: owned, error: ownedError } = await supabase
    .from("documents")
    .select("id, title, owner_id, source_filename, created_at, updated_at")
    .eq("owner_id", userId)
    .order("updated_at", { ascending: false });

  if (ownedError) {
    return NextResponse.json({ error: ownedError.message }, { status: 500 });
  }

  // Get shared documents
  const { data: shares, error: sharesError } = await supabase
    .from("document_shares")
    .select("document_id, permission")
    .eq("user_id", userId);

  if (sharesError) {
    return NextResponse.json({ error: sharesError.message }, { status: 500 });
  }

  let shared: Array<Record<string, unknown>> = [];
  if (shares && shares.length > 0) {
    const sharedIds = shares.map((s) => s.document_id);
    const { data: sharedDocs, error: sharedError } = await supabase
      .from("documents")
      .select("id, title, owner_id, source_filename, created_at, updated_at")
      .in("id", sharedIds)
      // CRITICAL: exclude any document the current user already owns.
      // Without this guard a document can appear in BOTH "My Documents"
      // and "Shared With Me" if a share row exists for the owner themselves.
      .neq("owner_id", userId)
      .order("updated_at", { ascending: false });

    if (sharedError) {
      return NextResponse.json({ error: sharedError.message }, { status: 500 });
    }

    // Fetch owner names for shared docs
    const ownerIds = [...new Set((sharedDocs || []).map((d) => d.owner_id))];
    const { data: owners } = await supabase
      .from("users")
      .select("id, name")
      .in("id", ownerIds);

    const ownerMap = new Map((owners || []).map((u) => [u.id, u.name]));
    const shareMap = new Map(shares.map((s) => [s.document_id, s.permission]));

    shared = (sharedDocs || []).map((doc) => ({
      ...doc,
      owner_name: ownerMap.get(doc.owner_id) || doc.owner_id,
      permission: shareMap.get(doc.id) || "viewer",
    }));
  }

  return NextResponse.json({ owned: owned || [], shared });
}

/**
 * POST /api/documents — Create a new document.
 */
export async function POST(request: NextRequest) {
  const userId = getUserId(request);
  const body = await request.json();
  const title = body.title || "Untitled Document";

  const id = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("documents")
    .insert({
      id,
      title,
      content_html: "",
      owner_id: userId,
      source_filename: null,
      created_at: now,
      updated_at: now,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
