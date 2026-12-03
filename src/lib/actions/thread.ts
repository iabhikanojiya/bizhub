"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ReplyResult = { ok: true } | { ok: false; message: string };

/** Post a reply in an enquiry thread. RLS: only the two businesses, and not once closed. */
export async function sendReply(enquiryId: string, body: string): Promise<ReplyResult> {
  const text = body.trim();
  if (!text) return { ok: false, message: "Write a message first." };
  if (text.length > 2000) return { ok: false, message: "Keep replies under 2000 characters." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Please log in again." };

  const { error } = await supabase.from("enquiry_messages").insert({ enquiry_id: enquiryId, body: text });
  if (error) {
    console.error("sendReply", error.message);
    const { data: e } = await supabase.from("enquiries").select("status").eq("id", enquiryId).maybeSingle();
    return {
      ok: false,
      message: e?.status === "closed" ? "This enquiry is closed. Reopen it to reply." : "We couldn't send your reply. Please try again.",
    };
  }
  revalidatePath("/company/enquiries", "layout");
  revalidatePath("/contractor/enquiries", "layout");
  return { ok: true };
}

/** Mark this user's notifications about one enquiry as read (called when the thread is opened). */
export async function markEnquiryRead(enquiryId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", user.id)
    .eq("entity_type", "enquiry")
    .eq("entity_id", enquiryId)
    .eq("is_read", false);
}

export async function markNotificationsRead(ids: string[] | "all") {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  let q = supabase.from("notifications").update({ is_read: true }).eq("user_id", user.id).eq("is_read", false);
  if (ids !== "all") q = q.in("id", ids);
  await q;
}
