"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMyBusiness } from "@/lib/business";
import type { EnquiryStatus, RequirementStatus } from "@/lib/supabase/database.types";

type Result = { ok: true } | { ok: false; message: string };

const ENQUIRY_STATUSES: EnquiryStatus[] = ["new", "contacted", "in_progress", "closed"];

/** Either party of an enquiry can move it along (RLS: enquiries_update_involved). */
export async function updateEnquiryStatus(id: string, status: EnquiryStatus): Promise<Result> {
  if (!ENQUIRY_STATUSES.includes(status)) return { ok: false, message: "Unknown status." };
  const me = await getMyBusiness();
  if (me.kind !== "company" && me.kind !== "contractor") return { ok: false, message: "Not allowed." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("enquiries").update({ status }).eq("id", id).select("id").maybeSingle();
  if (error || !data) return { ok: false, message: "We couldn't update this enquiry." };
  revalidatePath(me.kind === "company" ? "/company/enquiries" : "/contractor/enquiries");
  revalidatePath(me.kind === "company" ? "/company" : "/contractor");
  return { ok: true };
}

/** Company owner publishes, closes or re-opens one of their own requirements. */
export async function setRequirementStatus(id: string, status: Extract<RequirementStatus, "published" | "closed" | "draft">): Promise<Result> {
  const me = await getMyBusiness();
  if (me.kind !== "company" || !me.company) return { ok: false, message: "Not allowed." };
  if (status === "published" && !me.complete) {
    return { ok: false, message: `Complete your profile first: ${me.missing.join(", ")}.` };
  }
  const supabase = await createClient();
  const patch: { status: typeof status; published_at?: string } = { status };
  if (status === "published") patch.published_at = new Date().toISOString();
  const { data, error } = await supabase
    .from("requirements")
    .update(patch)
    .eq("id", id)
    .eq("company_id", me.company.id)
    .select("id")
    .maybeSingle();
  if (error || !data) return { ok: false, message: "We couldn't update this requirement." };
  revalidatePath("/company/requirements");
  revalidatePath("/company");
  revalidatePath("/requirements");
  revalidatePath(`/requirements/${id}`);
  return { ok: true };
}

export async function deleteRequirement(id: string): Promise<Result> {
  const me = await getMyBusiness();
  if (me.kind !== "company" || !me.company) return { ok: false, message: "Not allowed." };
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("requirements")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("company_id", me.company.id)
    .eq("status", "draft");
  if (error || !count) return { ok: false, message: "Only drafts can be deleted. Close a published requirement instead." };
  revalidatePath("/company/requirements");
  return { ok: true };
}
