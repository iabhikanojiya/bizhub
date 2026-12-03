/**
 * Supabase Server Client
 * For Server Components, Server Actions, and Route Handlers.
 * Uses anon key and forwards cookies for RLS-based auth.
 * Never use service_role here — service_role bypasses RLS.
 */
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "./database.types";

export async function createClient() {
  const cookieStore = await cookies();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    console.warn("[Supabase] Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }

  return createServerClient<Database>(
    url ?? "https://placeholder.supabase.co",
    anonKey ?? "placeholder-anon-key",
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from Server Component — can be ignored if middleware refreshes
          }
        },
      },
    }
  );
}

/**
 * Service role client — SERVER ONLY, never import in client components.
 * Bypasses RLS. Use only in trusted server contexts (webhooks, admin scripts, seeding).
 * Requires SUPABASE_SERVICE_ROLE_KEY.
 */
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database as DB } from "./database.types";

export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL for service client");
  }

  return createSupabaseClient<DB>(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
