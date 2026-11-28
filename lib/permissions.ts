import { supabase } from "./supabase";

export type Permission = "owner" | "editor" | "viewer" | "none";

export interface PermissionResult {
  permission: Permission;
  document: {
    id: string;
    title: string;
    content_html: string;
    owner_id: string;
    source_filename: string | null;
    created_at: string;
    updated_at: string;
  } | null;
}

/**
 * Determine the effective permission a user has on a document.
 * Returns 'owner' | 'editor' | 'viewer' | 'none'.
 */
export async function getDocumentPermission(
  documentId: string,
  userId: string
): Promise<PermissionResult> {
  // Fetch the document
  const { data: doc, error: docError } = await supabase
    .from("documents")
    .select("*")
    .eq("id", documentId)
    .single();

  if (docError || !doc) {
    return { permission: "none", document: null };
  }

  // Owner has full access
  if (doc.owner_id === userId) {
    return { permission: "owner", document: doc };
  }

  // Check for shares
  const { data: share } = await supabase
    .from("document_shares")
    .select("permission")
    .eq("document_id", documentId)
    .eq("user_id", userId)
    .single();

  if (share) {
    return {
      permission: share.permission as Permission,
      document: doc,
    };
  }

  return { permission: "none", document: null };
}
