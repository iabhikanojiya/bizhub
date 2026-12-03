"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getMyBusiness } from "@/lib/business";
import { normalizePhone } from "@/lib/phone";
import { companyProfileSchema, contractorProfileSchema } from "@/schemas";

export type ProfileFormState = {
  ok: boolean;
  error: string | null;
  fieldErrors: Record<string, string>;
  /** Submitted values, so the form can be re-rendered without losing input. */
  values?: Record<string, string | string[]>;
  /** Increments on every submit; forms use it as a key to remount with `values`. */
  attempt: number;
};

const MULTI = new Set(["services", "serviceCities", "industriesServed"]);
function valuesOf(formData: FormData) {
  const out: Record<string, string | string[]> = {};
  for (const key of new Set(formData.keys())) {
    if (key.startsWith("$ACTION")) continue;
    out[key] = MULTI.has(key) ? formData.getAll(key).map(String) : String(formData.get(key) ?? "");
  }
  return out;
}

const blankToNull = (v: string | undefined | null) => (v && v.trim() ? v.trim() : null);

function fieldErrorsOf(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const key = String(i.path[0] ?? "form");
    if (!out[key]) out[key] = i.message;
  }
  return out;
}

/** Only internal paths (own dashboard or a public listing) are accepted as a post-save destination. */
function safeReturn(next: FormDataEntryValue | null, base: string) {
  const v = typeof next === "string" ? next : "";
  if (!v.startsWith("/") || v.startsWith("//") || v.includes("\\")) return null;
  const allowed = [base, "/requirements/", "/companies/", "/contractors/"];
  return allowed.some((p) => v.startsWith(p)) ? v : null;
}

export async function saveCompanyProfile(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const me = await getMyBusiness();
  if (me.kind !== "company" || !me.company) {
    return { ok: false, error: "Only company accounts can edit a company profile.", fieldErrors: {}, values: valuesOf(formData), attempt: _prev.attempt + 1 };
  }

  const parsed = companyProfileSchema.safeParse({
    name: formData.get("name") ?? "",
    industry: formData.get("industry") ?? "",
    city: formData.get("city") ?? "",
    contactName: formData.get("contactName") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
    address: formData.get("address") ?? "",
    website: formData.get("website") ?? "",
    employeeCount: formData.get("employeeCount") ?? "",
    gst: formData.get("gst") ?? "",
    description: formData.get("description") ?? "",
  });
  if (!parsed.success) {
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrorsOf(parsed.error.issues), values: valuesOf(formData), attempt: _prev.attempt + 1 };
  }
  const v = parsed.data;
  const supabase = await createClient();

  const { error: companyError } = await supabase
    .from("companies")
    .update({
      name: v.name,
      industry: v.industry,
      city: v.city,
      address: blankToNull(v.address),
      website: blankToNull(v.website),
      employee_count: blankToNull(v.employeeCount),
      gst: blankToNull(v.gst)?.toUpperCase() ?? null,
      description: blankToNull(v.description),
    })
    .eq("id", me.company.id);
  if (companyError) {
    console.error("saveCompanyProfile company", companyError.message);
    return { ok: false, error: "We couldn't save your company details. Please try again.", fieldErrors: {}, values: valuesOf(formData), attempt: _prev.attempt + 1 };
  }

  const { error: contactError } = await supabase.from("company_contacts").upsert({
    company_id: me.company.id,
    contact_name: v.contactName,
    phone: normalizePhone(v.phone),
    email: v.email.toLowerCase(),
  });
  if (contactError) {
    console.error("saveCompanyProfile contact", contactError.message);
    return { ok: false, error: "We couldn't save your contact details. Please try again.", fieldErrors: {}, values: valuesOf(formData), attempt: _prev.attempt + 1 };
  }

  revalidatePath("/company", "layout");
  revalidatePath(`/companies/${me.company.id}`);
  const next = safeReturn(formData.get("next"), "/company");
  if (next) redirect(next);
  return { ok: true, error: null, fieldErrors: {}, attempt: _prev.attempt + 1 };
}

export async function saveContractorProfile(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const me = await getMyBusiness();
  if (me.kind !== "contractor" || !me.contractor) {
    return { ok: false, error: "Only contractor accounts can edit a contractor profile.", fieldErrors: {}, values: valuesOf(formData), attempt: _prev.attempt + 1 };
  }

  const num = (k: string) => {
    const raw = String(formData.get(k) ?? "").trim();
    return raw === "" ? undefined : Number(raw);
  };
  const parsed = contractorProfileSchema.safeParse({
    businessName: formData.get("businessName") ?? "",
    city: formData.get("city") ?? "",
    services: formData.getAll("services").map(String),
    serviceCities: formData.getAll("serviceCities").map(String),
    workerCapacity: num("workerCapacity") ?? NaN,
    contactName: formData.get("contactName") ?? "",
    phone: formData.get("phone") ?? "",
    email: formData.get("email") ?? "",
    experienceYears: num("experienceYears"),
    industriesServed: formData.getAll("industriesServed").map(String),
    address: formData.get("address") ?? "",
    gst: formData.get("gst") ?? "",
    description: formData.get("description") ?? "",
  });
  if (!parsed.success) {
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fieldErrorsOf(parsed.error.issues), values: valuesOf(formData), attempt: _prev.attempt + 1 };
  }
  const v = parsed.data;
  const supabase = await createClient();
  const contractorId = me.contractor.id;

  const { error: rowError } = await supabase
    .from("contractors")
    .update({
      business_name: v.businessName,
      city: v.city,
      service_cities: v.serviceCities,
      worker_capacity: v.workerCapacity,
      experience_years: v.experienceYears ?? null,
      industries_served: v.industriesServed?.length ? v.industriesServed : null,
      address: blankToNull(v.address),
      gst: blankToNull(v.gst)?.toUpperCase() ?? null,
      description: blankToNull(v.description),
    })
    .eq("id", contractorId);
  if (rowError) {
    console.error("saveContractorProfile row", rowError.message);
    return { ok: false, error: "We couldn't save your business details. Please try again.", fieldErrors: {}, values: valuesOf(formData), attempt: _prev.attempt + 1 };
  }

  // Services: resolve slugs to ids, then replace the set
  const { data: cats, error: catError } = await supabase.from("categories").select("id, slug").in("slug", v.services);
  if (catError || !cats?.length) {
    return { ok: false, error: "We couldn't save your services. Please try again.", fieldErrors: {}, values: valuesOf(formData), attempt: _prev.attempt + 1 };
  }
  const wanted = new Set(cats.map((c) => c.id));
  const { data: current } = await supabase.from("contractor_categories").select("category_id").eq("contractor_id", contractorId);
  const have = new Set((current ?? []).map((c) => c.category_id));
  const toRemove = [...have].filter((id) => !wanted.has(id));
  const toAdd = [...wanted].filter((id) => !have.has(id));
  if (toRemove.length) {
    await supabase.from("contractor_categories").delete().eq("contractor_id", contractorId).in("category_id", toRemove);
  }
  if (toAdd.length) {
    const { error } = await supabase
      .from("contractor_categories")
      .insert(toAdd.map((category_id) => ({ contractor_id: contractorId, category_id })));
    if (error) {
      console.error("saveContractorProfile services", error.message);
      return { ok: false, error: "We couldn't save your services. Please try again.", fieldErrors: {}, values: valuesOf(formData), attempt: _prev.attempt + 1 };
    }
  }

  const { error: contactError } = await supabase.from("contractor_contacts").upsert({
    contractor_id: contractorId,
    contact_name: v.contactName,
    phone: normalizePhone(v.phone),
    email: blankToNull(v.email)?.toLowerCase() ?? null,
  });
  if (contactError) {
    console.error("saveContractorProfile contact", contactError.message);
    return { ok: false, error: "We couldn't save your contact details. Please try again.", fieldErrors: {}, values: valuesOf(formData), attempt: _prev.attempt + 1 };
  }

  revalidatePath("/contractor", "layout");
  revalidatePath(`/contractors/${contractorId}`);
  const next = safeReturn(formData.get("next"), "/contractor");
  if (next) redirect(next);
  return { ok: true, error: null, fieldErrors: {}, attempt: _prev.attempt + 1 };
}
