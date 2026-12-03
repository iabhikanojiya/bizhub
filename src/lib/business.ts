/**
 * Server-side view of "who is this user and what business do they run".
 *
 * Profile completeness mirrors public.has_complete_profile() in the database
 * (migration 20261201000001). The database is the final authority — RLS rejects
 * job posts and enquiries from incomplete profiles — this module exists so the
 * UI can show exactly which fields are still missing.
 */
import { createClient } from "@/lib/supabase/server";
import { getAuthUser, getOwnProfile, perRequest } from "@/lib/supabase/session";
import type { Database } from "@/lib/supabase/database.types";

type Tables = Database["public"]["Tables"];
export type CompanyRow = Tables["companies"]["Row"];
export type ContractorRow = Tables["contractors"]["Row"];
export type ContactRow = { contact_name: string | null; phone: string | null; email: string | null };

export type MyBusiness =
  | { kind: "anon" }
  | { kind: "norole"; userId: string }
  | { kind: "admin"; userId: string }
  | {
      kind: "company";
      userId: string;
      email: string | null;
      company: CompanyRow | null;
      contact: ContactRow | null;
      complete: boolean;
      missing: string[];
    }
  | {
      kind: "contractor";
      userId: string;
      email: string | null;
      contractor: ContractorRow | null;
      contact: ContactRow | null;
      services: string[]; // category slugs
      complete: boolean;
      missing: string[];
    };

const filled = (v: unknown) => (Array.isArray(v) ? v.length > 0 : typeof v === "number" ? v > 0 : !!String(v ?? "").trim());

export function companyMissing(company: CompanyRow | null, contact: ContactRow | null): string[] {
  const checks: [string, unknown][] = [
    ["Company name", company?.name],
    ["Industry", company?.industry],
    ["City", company?.city],
    ["HR / contact person", contact?.contact_name],
    ["Contact phone", contact?.phone],
    ["Contact email", contact?.email],
  ];
  return checks.filter(([, v]) => !filled(v)).map(([label]) => label);
}

export function contractorMissing(contractor: ContractorRow | null, contact: ContactRow | null, services: string[]): string[] {
  const checks: [string, unknown][] = [
    ["Business name", contractor?.business_name],
    ["Base city", contractor?.city],
    ["Services offered", services],
    ["Cities you serve", contractor?.service_cities],
    ["Worker capacity", contractor?.worker_capacity ?? 0],
    ["Contact person", contact?.contact_name],
    ["Contact phone", contact?.phone],
  ];
  return checks.filter(([, v]) => !filled(v)).map(([label]) => label);
}

/**
 * The signed-in user's business (company or contractor), its private contact and
 * services, and what's missing from the profile. Memoised per request.
 */
export const getMyBusiness = perRequest(async (): Promise<MyBusiness> => {
  const user = await getAuthUser();
  if (!user) return { kind: "anon" };

  const { profile } = await getOwnProfile(user.id);
  if (!profile?.role) return { kind: "norole", userId: user.id };
  if (profile.role === "admin") return { kind: "admin", userId: user.id };

  const supabase = await createClient();
  if (profile.role === "company") {
    // Company and its private contact in one round trip
    const { data } = await supabase
      .from("companies")
      .select("*, company_contacts(contact_name, phone, email)")
      .eq("claimed_by", user.id)
      .limit(1)
      .maybeSingle();
    const { company_contacts: cc, ...company } = (data ?? { company_contacts: null }) as CompanyRow & { company_contacts: ContactRow | ContactRow[] | null };
    const contact = (Array.isArray(cc) ? cc[0] : cc) ?? null;
    const row = data ? (company as CompanyRow) : null;
    const missing = companyMissing(row, contact);
    return { kind: "company", userId: user.id, email: profile.email, company: row, contact, complete: missing.length === 0, missing };
  }

  // Contractor, its private contact and its services in one round trip
  const { data } = await supabase
    .from("contractors")
    .select("*, contractor_contacts(contact_name, phone, email), contractor_categories(categories(slug))")
    .eq("claimed_by", user.id)
    .limit(1)
    .maybeSingle();
  const {
    contractor_contacts: cc,
    contractor_categories: cats,
    ...contractorFields
  } = (data ?? { contractor_contacts: null, contractor_categories: null }) as ContractorRow & {
    contractor_contacts: ContactRow | ContactRow[] | null;
    contractor_categories: { categories: { slug: string } | null }[] | null;
  };
  const contractor = data ? (contractorFields as ContractorRow) : null;
  const contact = (Array.isArray(cc) ? cc[0] : cc) ?? null;
  const services = (cats ?? []).map((row) => row.categories?.slug).filter((s): s is string => !!s);
  const missing = contractorMissing(contractor, contact, services);
  return {
    kind: "contractor",
    userId: user.id,
    email: profile.email,
    contractor,
    contact,
    services,
    complete: missing.length === 0,
    missing,
  };
});

/** What a viewer may see of a business's or job post's contact details. */
export type ContactAccess =
  | { state: "anon" }
  | { state: "incomplete"; profileHref: string }
  | { state: "visible"; contact: ContactRow }
  /** Not revealed yet: the viewer can reveal it, using one of today's `remaining` reveals. */
  | { state: "hidden"; kind: ContactKind; id: string; remaining: number; limit: number }
  /** Daily reveal limit reached. */
  | { state: "limit"; limit: number };

export type ContactKind = "company" | "contractor" | "requirement";

type ContactForResult = {
  state: "anon" | "incomplete" | "not_found" | "hidden" | "limit" | "visible";
  remaining?: number;
  limit?: number;
  contact_name?: string | null;
  phone?: string | null;
  email?: string | null;
};

/** Map the database's contact_for() answer to what the contact panel renders. */
export function toContactAccess(r: ContactForResult | null, kind: ContactKind, id: string, profileHref: string): ContactAccess {
  switch (r?.state) {
    case "visible":
      return { state: "visible", contact: { contact_name: r.contact_name ?? null, phone: r.phone ?? null, email: r.email ?? null } };
    case "hidden":
      return { state: "hidden", kind, id, remaining: r.remaining ?? 0, limit: r.limit ?? 20 };
    case "limit":
      return { state: "limit", limit: r.limit ?? 20 };
    case "incomplete":
      return { state: "incomplete", profileHref };
    case "not_found":
      return { state: "visible", contact: { contact_name: null, phone: null, email: null } };
    default:
      return { state: "anon" };
  }
}

async function accessFor(me: MyBusiness): Promise<ContactAccess | null> {
  if (me.kind === "anon" || me.kind === "norole") return { state: "anon" };
  if (me.kind === "company" && !me.complete) return { state: "incomplete", profileHref: "/company/profile" };
  if (me.kind === "contractor" && !me.complete) return { state: "incomplete", profileHref: "/contractor/profile" };
  return null; // allowed to try — the database decides
}

/**
 * Contact details for a business or job post, through the database's contact_for()
 * (the contact tables themselves are readable only by their owner and the admin).
 * Never uses up a reveal: contacts not yet revealed come back as "hidden".
 */
export async function getContactAccess(kind: ContactKind, id: string, me?: MyBusiness): Promise<ContactAccess> {
  const viewer = me ?? (await getMyBusiness());
  const gate = await accessFor(viewer);
  if (gate) return gate;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("contact_for", { p_kind: kind, p_id: id, p_reveal: false });
  if (error) console.error("getContactAccess", error.message);
  return toContactAccess(data as ContactForResult | null, kind, id, profileHrefFor(viewer));
}

function profileHrefFor(me: MyBusiness) {
  return me.kind === "contractor" ? "/contractor/profile" : "/company/profile";
}

/** Enquiry button state for a viewer looking at a company / job post / contractor. */
export function enquiryViewerFor(
  me: MyBusiness,
  target: "company" | "requirement" | "contractor",
): { state: "anon" } | { state: "incomplete"; profileHref: string } | { state: "ready" } | { state: "hidden" } {
  if (me.kind === "anon" || me.kind === "norole") return { state: "anon" };
  if (me.kind === "admin") return { state: "hidden" };
  if (target === "contractor") {
    if (me.kind !== "company") return { state: "hidden" };
    return me.complete ? { state: "ready" } : { state: "incomplete", profileHref: "/company/profile" };
  }
  if (me.kind !== "contractor") return { state: "hidden" };
  return me.complete ? { state: "ready" } : { state: "incomplete", profileHref: "/contractor/profile" };
}

export type EnquiryButtonState =
  | ReturnType<typeof enquiryViewerFor>
  | { state: "sent"; status: "new" | "contacted" | "in_progress" | "closed"; href: string };

/**
 * Enquiry button state including "already sent": one enquiry per job post (ever),
 * and one open direct enquiry between the same two businesses.
 */
export async function enquiryButtonState(
  me: MyBusiness,
  target: "company" | "requirement" | "contractor",
  targetId: string,
): Promise<EnquiryButtonState> {
  const base = enquiryViewerFor(me, target);
  if (base.state !== "ready") return base;

  const supabase = await createClient();
  let query;
  if (me.kind === "contractor" && me.contractor) {
    query =
      target === "requirement"
        ? supabase.from("enquiries").select("status").eq("contractor_id", me.contractor.id).eq("requirement_id", targetId)
        : supabase
            .from("enquiries")
            .select("status")
            .eq("contractor_id", me.contractor.id)
            .eq("company_id", targetId)
            .is("requirement_id", null)
            .neq("status", "closed");
  } else if (me.kind === "company" && me.company) {
    query = supabase
      .from("enquiries")
      .select("status")
      .eq("company_id", me.company.id)
      .eq("contractor_id", targetId)
      .is("requirement_id", null)
      .neq("status", "closed");
  } else {
    return base;
  }
  const { data } = await query.order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!data) return base;
  return { state: "sent", status: data.status, href: me.kind === "company" ? "/company/enquiries" : "/contractor/enquiries" };
}
