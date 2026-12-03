"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getMyBusiness } from "@/lib/business";
import { normalizePhone } from "@/lib/phone";
import { requirementSchema, type RequirementFormValues } from "@/schemas";

export type CreateRequirementResult =
  | { ok: true; id: string }
  | { ok: false; message: string; profileHref?: string };

/**
 * Creates a job post for the signed-in company. The company is always derived
 * from the session (never trusted from the client). Requires a complete company
 * profile — the database enforces the same rule via RLS.
 */
export async function createRequirement(values: RequirementFormValues, publish: boolean): Promise<CreateRequirementResult> {
  const parsed = requirementSchema.safeParse(values);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  const v = parsed.data;

  const me = await getMyBusiness();
  if (me.kind !== "company" || !me.company) {
    return { ok: false, message: "Only company accounts can post requirements." };
  }
  if (!me.complete) {
    return {
      ok: false,
      message: `Complete your company profile first: ${me.missing.join(", ")}.`,
      profileHref: "/company/profile?next=/company/requirements/new",
    };
  }

  const supabase = await createClient();
  const [{ data: cat }, { data: loc }] = await Promise.all([
    supabase.from("categories").select("id").eq("slug", v.category).maybeSingle(),
    supabase.from("locations").select("id").eq("city", v.location).maybeSingle(),
  ]);

  const { data: created, error } = await supabase
    .from("requirements")
    .insert({
      company_id: me.company.id,
      title: v.title,
      description: v.description,
      category_id: cat?.id ?? null,
      location_id: loc?.id ?? null,
      location_text: v.location,
      quantity: v.workersRequired,
      unit: "workers",
      duration: v.contractDuration,
      start_date: v.startDate || null,
      status: publish ? "published" : "draft",
      source: "company",
      created_by: me.userId,
      published_at: publish ? new Date().toISOString() : null,
    })
    .select("id")
    .single();

  if (error || !created) {
    console.error("createRequirement", error?.message);
    return { ok: false, message: "We couldn't save this requirement. Please try again." };
  }

  const { error: contactError } = await supabase.from("requirement_contacts").insert({
    requirement_id: created.id,
    contact_name: v.contactName,
    phone: normalizePhone(v.contactPhone),
    email: v.contactEmail ? v.contactEmail.toLowerCase() : null,
  });
  if (contactError) {
    console.error("createRequirement contact", contactError.message);
    // The post exists; contractors fall back to the company contact
  }

  revalidatePath("/company/requirements");
  revalidatePath("/requirements");
  return { ok: true, id: created.id };
}
