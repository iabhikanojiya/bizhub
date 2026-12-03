"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMyBusiness } from "@/lib/business";
import { enquirySchema } from "@/schemas";

export type EnquiryTarget =
  | { kind: "requirement"; id: string } // contractor -> a company's job post
  | { kind: "company"; id: string } // contractor -> company
  | { kind: "contractor"; id: string }; // company -> contractor

export type EnquiryResult =
  | { ok: true }
  | { ok: false; reason: "login" | "incomplete" | "role" | "invalid" | "duplicate" | "error"; message: string; profileHref?: string };

// Postgres unique_violation — one enquiry per job post / one open direct enquiry (DB indexes)
const UNIQUE_VIOLATION = "23505";
const DUPLICATE_POST = "You've already sent an enquiry for this job post. Track it in your Enquiries inbox.";
const DUPLICATE_DIRECT = "You already have an open enquiry with this business. Track it in your Enquiries inbox.";

export async function sendEnquiry(target: EnquiryTarget, message: string): Promise<EnquiryResult> {
  const parsed = enquirySchema.safeParse({ message });
  if (!parsed.success) {
    return { ok: false, reason: "invalid", message: parsed.error.issues[0]?.message ?? "Please check your message." };
  }

  const me = await getMyBusiness();
  if (me.kind === "anon" || me.kind === "norole") {
    return { ok: false, reason: "login", message: "Log in to send an enquiry." };
  }
  if (me.kind === "admin") {
    return { ok: false, reason: "role", message: "Admin accounts can't send enquiries." };
  }

  const supabase = await createClient();

  if (me.kind === "contractor") {
    if (target.kind === "contractor") {
      return { ok: false, reason: "role", message: "Contractors can enquire with companies and their job posts." };
    }
    if (!me.complete || !me.contractor) {
      return {
        ok: false,
        reason: "incomplete",
        message: `Complete your profile first: ${me.missing.join(", ")}.`,
        profileHref: "/contractor/profile",
      };
    }
    let companyId = target.id;
    let requirementId: string | null = null;
    if (target.kind === "requirement") {
      const { data: req } = await supabase
        .from("requirements")
        .select("id, company_id, status")
        .eq("id", target.id)
        .maybeSingle();
      if (!req || req.status !== "published") {
        return { ok: false, reason: "invalid", message: "This job post is no longer open." };
      }
      companyId = req.company_id;
      requirementId = req.id;
    }
    // One enquiry per job post (ever); one open direct enquiry with a company
    let existing = supabase.from("enquiries").select("id").eq("contractor_id", me.contractor.id);
    existing = requirementId
      ? existing.eq("requirement_id", requirementId)
      : existing.eq("company_id", companyId).is("requirement_id", null).neq("status", "closed");
    const { data: already } = await existing.limit(1).maybeSingle();
    if (already) {
      return { ok: false, reason: "duplicate", message: requirementId ? DUPLICATE_POST : DUPLICATE_DIRECT };
    }

    const { error } = await supabase.from("enquiries").insert({
      company_id: companyId,
      contractor_id: me.contractor.id,
      requirement_id: requirementId,
      initiated_by: me.userId,
      message: parsed.data.message,
    });
    if (error) {
      if (error.code === UNIQUE_VIOLATION) {
        return { ok: false, reason: "duplicate", message: requirementId ? DUPLICATE_POST : DUPLICATE_DIRECT };
      }
      console.error("sendEnquiry contractor", error.message);
      return { ok: false, reason: "error", message: "We couldn't send your enquiry. Please try again." };
    }
    revalidatePath("/contractor/enquiries");
    revalidatePath(requirementId ? `/requirements/${requirementId}` : `/companies/${companyId}`);
    return { ok: true };
  }

  // Company
  if (target.kind !== "contractor") {
    return { ok: false, reason: "role", message: "Companies can enquire with contractors." };
  }
  if (!me.complete || !me.company) {
    return {
      ok: false,
      reason: "incomplete",
      message: `Complete your profile first: ${me.missing.join(", ")}.`,
      profileHref: "/company/profile",
    };
  }
  const { data: already } = await supabase
    .from("enquiries")
    .select("id")
    .eq("company_id", me.company.id)
    .eq("contractor_id", target.id)
    .is("requirement_id", null)
    .neq("status", "closed")
    .limit(1)
    .maybeSingle();
  if (already) return { ok: false, reason: "duplicate", message: DUPLICATE_DIRECT };

  const { error } = await supabase.from("enquiries").insert({
    company_id: me.company.id,
    contractor_id: target.id,
    initiated_by: me.userId,
    message: parsed.data.message,
  });
  if (error) {
    if (error.code === UNIQUE_VIOLATION) return { ok: false, reason: "duplicate", message: DUPLICATE_DIRECT };
    console.error("sendEnquiry company", error.message);
    return { ok: false, reason: "error", message: "We couldn't send your enquiry. Please try again." };
  }
  revalidatePath("/company/enquiries");
  revalidatePath(`/contractors/${target.id}`);
  return { ok: true };
}
