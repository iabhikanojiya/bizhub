import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/supabase-health
 * Basic connectivity test for Supabase. Does not expose secrets.
 * Returns:
 *  - ok:true if env set and a simple public read succeeds
 *  - ok:false with hint if env missing or query fails
 * Safe to call from browser; uses anon key only.
 */
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return NextResponse.json(
      {
        ok: false,
        configured: false,
        hint: "Supabase is not configured.",
      },
      { status: 200 }
    );
  }

  try {
    const supabase = await createClient();
    // Simple public read that should succeed even with RLS (categories are public)
    const { error } = await supabase.from("categories").select("id").limit(1);

    if (error) {
      console.error("supabase-health", error.message);
      // If tables not migrated yet, this will error — report but not crash
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          hint: "Database query failed. Check the server logs.",
        },
        { status: 200 }
      );
    }

    return NextResponse.json({ ok: true, configured: true });
  } catch (e) {
    console.error("supabase-health", e instanceof Error ? e.message : String(e));
    return NextResponse.json(
      { ok: false, configured: true },
      { status: 200 }
    );
  }
}
