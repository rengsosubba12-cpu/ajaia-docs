import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

/**
 * GET /api/users — List all seeded users (for the share modal)
 */
export async function GET(_request: NextRequest) {
  const { data, error } = await supabase
    .from("users")
    .select("id, name, email, role_title")
    .order("name");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}
