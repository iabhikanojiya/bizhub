/**
 * Per-request memoisation for Server Components.
 *
 * Layouts, the site header and pages all need "who is signed in" and "which business
 * is theirs". In this Next.js version a layout and its page don't share React's
 * cache(), so results are keyed on the request's headers object, which is the same
 * for every segment of one request and is garbage-collected with it.
 *
 * Server-action requests (form saves) are never memoised: the action changes data
 * and Next re-renders the page in the same request, which must see the new data.
 */
import { headers } from "next/headers";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

async function requestKey(): Promise<object | null> {
  try {
    const h = await headers();
    return h.get("next-action") ? null : h;
  } catch {
    return null; // outside a request: don't memoise
  }
}

/** Wrap a no-argument loader so it runs at most once per page request. */
export function perRequest<T>(load: () => Promise<T>): () => Promise<T> {
  const store = new WeakMap<object, Promise<T>>();
  return async () => {
    const key = await requestKey();
    if (!key) return load();
    let p = store.get(key);
    if (!p) {
      p = load();
      store.set(key, p);
    }
    return p;
  };
}

/** Wrap a one-argument loader so it runs at most once per page request per argument. */
export function perRequestBy<A, T>(load: (arg: A) => Promise<T>): (arg: A) => Promise<T> {
  const store = new WeakMap<object, Map<A, Promise<T>>>();
  return async (arg: A) => {
    const key = await requestKey();
    if (!key) return load(arg);
    let m = store.get(key);
    if (!m) {
      m = new Map();
      store.set(key, m);
    }
    let p = m.get(arg);
    if (!p) {
      p = load(arg);
      m.set(arg, p);
    }
    return p;
  };
}

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type ProfileResult = { profile: ProfileRow | null; error: { message: string } | null };

/** The signed-in user (verified with the auth server), or null. */
export const getAuthUser = perRequest(async (): Promise<User | null> => {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  return error ? null : user;
});

/** The signed-in user's full profiles row. */
export const getOwnProfile = perRequestBy(async (userId: string): Promise<ProfileResult> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  return { profile: data, error };
});
