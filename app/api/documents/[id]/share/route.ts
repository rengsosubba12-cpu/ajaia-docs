import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { getDocumentPermission } from "@/lib/permissions";

type RouteContext = { params: Promise<{ id: string }> };

function getUserId(request: NextRequest): string {
  return request.headers.get("x-user-id") || "u_alice";
}

/**
 * POST /api/documents/[id]/share — Share a document with another user (owner only).
 */
export async function POST(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const userId = getUserId(request);

  const { permission } = await getDocumentPermission(id, userId);

  if (permission !== "owner") {
    return NextResponse.json(
      { error: "Only the owner can manage sharing." },
      { status: 403 }
    );
  }

  const body = await request.json();
  const { user_id, permission: sharePermission } = body;

  if (!user_id || !sharePermission) {
    return NextResponse.json(
      { error: "user_id and permission are required." },
      { status: 400 }
    );
  }

  if (!["editor", "viewer"].includes(sharePermission)) {
    return NextResponse.json(
      { error: "Permission must be 'editor' or 'viewer'." },
      { status: 400 }
    );
  }

  if (user_id === userId) {
    return NextResponse.json(
      { error: "Cannot share a document with yourself." },
      { status: 400 }
    );
  }

  // Check if user exists
  const { data: targetUser, error: userError } = await supabase
    .from("users")
    .select("id")
    .eq("id", user_id)
    .single();

  if (userError || !targetUser) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  // Upsert the share (update if exists)
  const { data: existingShare } = await supabase
    .from("document_shares")
    .select("id")
    .eq("document_id", id)
    .eq("user_id", user_id)
    .single();

  if (existingShare) {
    const { error } = await supabase
      .from("document_shares")
      .update({ permission: sharePermission })
      .eq("id", existingShare.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  } else {
    const { error } = await supabase.from("document_shares").insert({
      document_id: id,
      user_id,
      permission: sharePermission,
      shared_at: new Date().toISOString(),
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }

  return NextResponse.json({ success: true }, { status: 200 });
}

/**
 * DELETE /api/documents/[id]/share — Revoke access for a user (owner only).
 */
export async function DELETE(request: NextRequest, context: RouteContext) {
  const { id } = await context.params;
  const userId = getUserId(request);

  const { permission } = await getDocumentPermission(id, userId);

  if (permission !== "owner") {
    return NextResponse.json(
      { error: "Only the owner can manage sharing." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const targetUserId = searchParams.get("user_id");

  if (!targetUserId) {
    return NextResponse.json(
      { error: "user_id query parameter is required." },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("document_shares")
    .delete()
    .eq("document_id", id)
    .eq("user_id", targetUserId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
