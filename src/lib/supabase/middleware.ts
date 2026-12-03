/**
 * Supabase Middleware — refreshes the auth session on every request.
 * Returns the response carrying any refreshed cookies, plus the client and user
 * so the caller can make authorization decisions without a second getUser().
 */
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";
import type { Database } from "./database.types";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // If env not set, skip refreshing but still pass through
  if (!url || !anonKey) {
    return { response: supabaseResponse, supabase: null, user: null as User | null };
  }

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // Refresh session if expired — required for Server Components to have fresh auth
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { response: supabaseResponse, supabase, user };
}
