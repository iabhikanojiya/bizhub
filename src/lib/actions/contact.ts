"use server";

import { createClient } from "@/lib/supabase/server";
import { getMyBusiness, toContactAccess, type ContactAccess, type ContactKind } from "@/lib/business";

const KINDS: ContactKind[] = ["company", "contractor", "requirement"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Reveal one business's / job post's contact. The database enforces the daily limit. */
export async function revealContact(kind: ContactKind, id: string): Promise<ContactAccess> {
  if (!KINDS.includes(kind) || !UUID.test(id)) return { state: "anon" };
  const me = await getMyBusiness();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("contact_for", { p_kind: kind, p_id: id, p_reveal: true });
  if (error) {
    console.error("revealContact", error.message);
    return { state: "anon" };
  }
  return toContactAccess(data as Parameters<typeof toContactAccess>[0], kind, id, me.kind === "contractor" ? "/contractor/profile" : "/company/profile");
}
