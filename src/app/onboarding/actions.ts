"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getMyBusiness } from "@/lib/business";
import { normalizePhone, isValidPhone } from "@/lib/phone";
import { CATEGORIES, INDUSTRIES, LOCATIONS } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { getCompanyForUser, getContractorForUser } from "@/lib/supabase/queries";
import { hasGoogleIdentity, homeForRole } from "@/lib/auth/redirects";
import { onboardingSchema } from "@/schemas";
import type { UserRole } from "@/lib/supabase/database.types";

export type ListingMatch = { id: string; name: string; city: string | null };
export type OnboardingState = {
  error: string | null;
  /** Team-added listings that look like this business: asked "Is this yours?" before creating a new one */
  matches?: ListingMatch[];
  values?: { businessName: string; city: string };
};

// Postgres unique_violation: another request already created this user's listing
const UNIQUE_VIOLATION = "23505";

/**
 * Completes first-time setup for a Google-authenticated user:
 *  1. Sets profiles.role once, from NULL to company/contractor (the DB trigger
 *     enforces that this is the user's own row and a Google session).
 *  2. Creates the user's business listing if they don't own one yet.
 * Safe to resubmit: an existing role or listing is reused, never duplicated.
 */
export async function completeOnboarding(_prev: OnboardingState, formData: FormData): Promise<OnboardingState> {
  const parsed = onboardingSchema.safeParse({
    role: formData.get("role"),
    businessName: formData.get("businessName") ?? "",
    city: formData.get("city"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }
  const values = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!profile) redirect("/login?error=profile_missing");
  if (profile.role === "admin") redirect("/admin");

  let role: UserRole | null = profile.role;
  if (!role) {
    if (!hasGoogleIdentity(user)) {
      return { error: "BizHub accounts are set up with Google sign-in. Please sign out and continue with Google." };
    }
    const { data: updated, error } = await supabase
      .from("profiles")
      .update({ role: values.role })
      .eq("id", user.id)
      .is("role", null)
      .select("role")
      .maybeSingle();
    if (error) {
      console.error("completeOnboarding role update failed", error.message);
      return { error: "We couldn't save your account type. Please try again." };
    }
    if (updated?.role) {
      role = updated.role;
    } else {
      // Another request set the role first; use whatever is stored
      const { data: current } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
      role = current?.role ?? null;
    }
    if (!role) return { error: "We couldn't save your account type. Please try again." };
  }

  // Before creating a new listing: is this business already listed by the team?
  // The user can say "this is mine" (claim request) or "none of these" (skipMatch=1).
  const owns = role === "company" ? await getCompanyForUser(user.id) : role === "contractor" ? await getContractorForUser(user.id) : null;
  if (!owns && (role === "company" || role === "contractor") && formData.get("skipMatch") !== "1") {
    const { data: matches, error: matchError } = await supabase.rpc("find_similar_listings", {
      p_kind: role,
      p_name: values.businessName,
      p_city: values.city,
    });
    if (matchError) console.error("find_similar_listings failed", matchError.message);
    if (matches?.length) {
      return { error: null, matches, values: { businessName: values.businessName, city: values.city } };
    }
  }

  // Idempotent: reuse an existing listing. The unique index on claimed_by
  // (migration 010) is the final safeguard against concurrent submissions.
  if (role === "company") {
    if (!(await getCompanyForUser(user.id))) {
      const { error } = await supabase.from("companies").insert({
        name: values.businessName,
        city: values.city,
        status: "active",
        verification_status: "unverified",
        claimed_by: user.id,
        created_by: user.id,
      });
      if (error && !(error.code === UNIQUE_VIOLATION && (await getCompanyForUser(user.id)))) {
        console.error("completeOnboarding company insert failed", error.message);
        return { error: "We couldn't create your company profile. Please try again." };
      }
    }
  } else if (role === "contractor") {
    if (!(await getContractorForUser(user.id))) {
      const { error } = await supabase.from("contractors").insert({
        business_name: values.businessName,
        city: values.city,
        status: "active",
        verification_status: "unverified",
        claimed_by: user.id,
        created_by: user.id,
      });
      if (error && !(error.code === UNIQUE_VIOLATION && (await getContractorForUser(user.id)))) {
        console.error("completeOnboarding contractor insert failed", error.message);
        return { error: "We couldn't create your contractor profile. Please try again." };
      }
    }
  }

  // Continue the setup wizard with the next missing step
  redirect("/onboarding");
}

// ---------------------------------------------------------------------------
// "This is my business": claim a team-added listing instead of creating one
// ---------------------------------------------------------------------------

export type ClaimRequestState = { error: string | null };

export async function requestListingClaim(_prev: ClaimRequestState, formData: FormData): Promise<ClaimRequestState> {
  const listingId = String(formData.get("listingId") ?? "");
  const kind = String(formData.get("kind") ?? "");
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  if (!phone || !isValidPhone(phone)) return { error: "Enter a valid 10-digit mobile number." };
  if (kind !== "company" && kind !== "contractor") return { error: "Something went wrong. Please try again." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("request_listing_claim", { p_kind: kind, p_listing_id: listingId, p_phone: phone });
  if (error) {
    console.error("request_listing_claim failed", error.message);
    const known = ["already managed", "already has a business", "doesn't match", "valid 10-digit"];
    return { error: known.some((k) => error.message.includes(k)) ? error.message : "We couldn't send your request. Please try again." };
  }
  redirect("/onboarding");
}

/** Withdraw the request and set up a new listing instead. */
export async function cancelListingClaim(): Promise<void> {
  const supabase = await createClient();
  await supabase.rpc("cancel_my_listing_claim");
  redirect("/onboarding?new=1");
}

// ---------------------------------------------------------------------------
// Wizard steps after the business listing exists
// ---------------------------------------------------------------------------

export type StepState = {
  error: string | null;
  fieldErrors: Record<string, string>;
  values?: Record<string, string | string[]>;
  attempt: number;
};

const stepSchemas = {
  company: {
    details: z.object({
      industry: z.enum(INDUSTRIES, { error: "Select your industry" }),
      contactName: z.string().trim().min(2, "Enter the HR / contact person's name").max(80),
    }),
    contact: z.object({
      phone: z.string().trim().refine((v) => isValidPhone(v), { message: "Enter a valid 10-digit Indian mobile number" }),
      email: z.string().trim().email("Enter a valid work email").max(120),
    }),
  },
  contractor: {
    services: z.object({
      services: z.array(z.enum(CATEGORIES.map((c) => c.id) as [string, ...string[]])).min(1, "Pick at least one service"),
      workerCapacity: z.number({ error: "Enter how many workers you can supply" }).int().min(1, "At least 1 worker").max(100000),
    }),
    coverage: z.object({
      serviceCities: z.array(z.enum(LOCATIONS)).min(1, "Pick at least one city"),
    }),
    contact: z.object({
      contactName: z.string().trim().min(2, "Enter the contact person's name").max(80),
      phone: z.string().trim().refine((v) => isValidPhone(v), { message: "Enter a valid 10-digit Indian mobile number" }),
    }),
  },
} as const;

export async function saveOnboardingStep(prev: StepState, formData: FormData): Promise<StepState> {
  const step = String(formData.get("step") ?? "");
  const values: Record<string, string | string[]> = {};
  for (const key of new Set(formData.keys())) {
    if (key.startsWith("$ACTION")) continue;
    values[key] = ["services", "serviceCities"].includes(key) ? formData.getAll(key).map(String) : String(formData.get(key) ?? "");
  }
  const fail = (error: string, fieldErrors: Record<string, string> = {}): StepState => ({
    error,
    fieldErrors,
    values,
    attempt: prev.attempt + 1,
  });

  const me = await getMyBusiness();
  const supabase = await createClient();

  if (me.kind === "company" && me.company) {
    const companyId = me.company.id;
    if (step === "details") {
      const parsed = stepSchemas.company.details.safeParse({ industry: values.industry, contactName: values.contactName });
      if (!parsed.success) return fail("Please fix the highlighted fields.", firstErrors(parsed.error.issues));
      const [{ error: e1 }, { error: e2 }] = await Promise.all([
        supabase.from("companies").update({ industry: parsed.data.industry }).eq("id", companyId),
        supabase.from("company_contacts").upsert({ company_id: companyId, contact_name: parsed.data.contactName }),
      ]);
      if (e1 || e2) return fail("We couldn't save this step. Please try again.");
    } else if (step === "contact") {
      const parsed = stepSchemas.company.contact.safeParse({ phone: values.phone, email: values.email });
      if (!parsed.success) return fail("Please fix the highlighted fields.", firstErrors(parsed.error.issues));
      const { error } = await supabase.from("company_contacts").upsert({
        company_id: companyId,
        contact_name: me.contact?.contact_name ?? null,
        phone: normalizePhone(parsed.data.phone),
        email: parsed.data.email.toLowerCase(),
      });
      if (error) return fail("We couldn't save this step. Please try again.");
    } else {
      return fail("Unknown step.");
    }
  } else if (me.kind === "contractor" && me.contractor) {
    const contractorId = me.contractor.id;
    if (step === "services") {
      const parsed = stepSchemas.contractor.services.safeParse({
        services: values.services ?? [],
        workerCapacity: values.workerCapacity ? Number(values.workerCapacity) : NaN,
      });
      if (!parsed.success) return fail("Please fix the highlighted fields.", firstErrors(parsed.error.issues));
      const { data: cats } = await supabase.from("categories").select("id").in("slug", parsed.data.services);
      if (!cats?.length) return fail("We couldn't save your services. Please try again.");
      await supabase.from("contractor_categories").delete().eq("contractor_id", contractorId);
      const [{ error: e1 }, { error: e2 }] = await Promise.all([
        supabase.from("contractor_categories").insert(cats.map((c) => ({ contractor_id: contractorId, category_id: c.id }))),
        supabase.from("contractors").update({ worker_capacity: parsed.data.workerCapacity }).eq("id", contractorId),
      ]);
      if (e1 || e2) return fail("We couldn't save this step. Please try again.");
    } else if (step === "coverage") {
      const parsed = stepSchemas.contractor.coverage.safeParse({ serviceCities: values.serviceCities ?? [] });
      if (!parsed.success) return fail("Please fix the highlighted fields.", firstErrors(parsed.error.issues));
      const { error } = await supabase.from("contractors").update({ service_cities: parsed.data.serviceCities }).eq("id", contractorId);
      if (error) return fail("We couldn't save this step. Please try again.");
    } else if (step === "contact") {
      const parsed = stepSchemas.contractor.contact.safeParse({ contactName: values.contactName, phone: values.phone });
      if (!parsed.success) return fail("Please fix the highlighted fields.", firstErrors(parsed.error.issues));
      const { error } = await supabase.from("contractor_contacts").upsert({
        contractor_id: contractorId,
        contact_name: parsed.data.contactName,
        phone: normalizePhone(parsed.data.phone),
        email: me.contact?.email ?? me.email ?? null,
      });
      if (error) return fail("We couldn't save this step. Please try again.");
    } else {
      return fail("Unknown step.");
    }
  } else {
    redirect("/onboarding");
  }

  // Finishing setup automatically puts the business in the admin's verification queue.
  // The database only allows this once the profile is complete, so earlier steps are a no-op.
  if (step === "contact") {
    const { error } = await supabase.rpc("request_verification", { p_gst: null });
    if (error && !error.message.includes("Complete your profile")) {
      console.error("auto verification request", error.message);
    }
  }

  revalidatePath("/", "layout");
  redirect("/onboarding");
}

function firstErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const k = String(i.path[0] ?? "form");
    if (!out[k]) out[k] = i.message;
  }
  return out;
}
