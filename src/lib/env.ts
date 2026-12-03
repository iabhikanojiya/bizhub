/**
 * Centralized env handling for Supabase.
 * Validates required env vars at runtime and provides typed access.
 */

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return { url, anonKey };
}

export function assertSupabaseEnv() {
  const { url, anonKey } = getSupabaseEnv();
  if (!url || !anonKey) {
    throw new Error(
      "Missing Supabase env: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local"
    );
  }
  return { url: url!, anonKey: anonKey! };
}

// Service role should never be accessed in browser
export function getServiceRoleEnv() {
  if (typeof window !== "undefined") {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY must never be accessed in the browser");
  }
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return key;
}
