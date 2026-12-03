/**
 * Supabase Browser Client
 * Safe to use in Client Components. Only uses anon key.
 */
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    // Allow build without env (e.g., CI) but warn. Do not throw in browser during build.
    if (typeof window !== "undefined") {
      console.warn("[Supabase] Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
    }
  }

  return createBrowserClient<Database>(
    url ?? "https://placeholder.supabase.co",
    anonKey ?? "placeholder-anon-key"
  );
}
