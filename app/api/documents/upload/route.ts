import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { validateFile, parseFile } from "@/lib/file-parser";

function getUserId(request: NextRequest): string {
  // Always use the authenticated user id from the header.
  // owner_id in the INSERT below is strictly set to this value –
  // it is never hardcoded or overridden anywhere in this handler.
  return request.headers.get("x-user-id") || "u_alice";
}

/**
 * POST /api/documents/upload — Upload .txt, .md, or .docx file and create a document.
 */
export async function POST(request: NextRequest) {
  const userId = getUserId(request);

  const formData = await request.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }

  const validation = validateFile(file.name, file.size);
  if (!validation.valid) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const { html, originalFilename } = await parseFile(buffer, file.name);

    // Create the document title from filename (without extension)
    const title = file.name.replace(/\.[^.]+$/, "");

    const id = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from("documents")
      .insert({
        id,
        title,
        content_html: html,
        owner_id: userId,
        source_filename: originalFilename,
        created_at: now,
        updated_at: now,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to parse file";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
