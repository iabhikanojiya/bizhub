/**
 * Public marketplace reads (Supabase), mapped to the UI domain types in
 * `@/types` so cards and pages render real listings. Contact details are never
 * part of these rows — see `getContactAccess` in `@/lib/business`.
 */
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import type { Company, Contractor, Requirement } from "@/types";
import { bannerUrl } from "@/lib/images";

type Tables = Database["public"]["Tables"];
type CompanyRow = Tables["companies"]["Row"];
type ContractorRow = Tables["contractors"]["Row"];
type RequirementRow = Tables["requirements"]["Row"];

type ContractorWithCats = ContractorRow & { contractor_categories: { categories: { slug: string } | null }[] | null };
type RequirementWithJoins = RequirementRow & {
  categories: { slug: string } | null;
  locations: { city: string } | null;
  companies: { name: string } | null;
};

export function toContractor(row: ContractorWithCats): Contractor {
  const cities = row.service_cities?.length ? row.service_cities : row.city ? [row.city] : [];
  return {
    id: row.id,
    businessName: row.business_name,
    contactPerson: "",
    phone: "",
    description: row.description ?? "",
    services: (row.contractor_categories ?? []).map((c) => c.categories?.slug).filter((s): s is string => !!s),
    workerCapacity: row.worker_capacity ?? 0,
    locations: cities,
    industriesServed: row.industries_served ?? [],
    experienceYears: row.experience_years ?? 0,
    gst: row.gst ?? undefined,
    coverImage: bannerUrl(row.cover_image_url, "contractor"),
    claimStatus: row.claimed_by ? "claimed" : "unclaimed",
    verificationStatus: row.verification_status,
    createdAt: row.created_at,
  };
}

export function toCompany(row: CompanyRow): Company {
  return {
    id: row.id,
    businessName: row.name,
    contactPerson: "",
    phone: "",
    industry: row.industry ?? "",
    description: row.description ?? "",
    location: row.city ?? "",
    address: row.address ?? "",
    website: row.website ?? undefined,
    gst: row.gst ?? undefined,
    coverImage: bannerUrl(row.cover_image_url),
    claimStatus: row.claimed_by ? "claimed" : "unclaimed",
    verificationStatus: row.verification_status,
    employeeCount: row.employee_count ?? undefined,
    createdAt: row.created_at,
  };
}

export function toRequirement(row: RequirementWithJoins): Requirement & { companyName?: string } {
  return {
    id: row.id,
    companyId: row.company_id,
    companyName: row.companies?.name,
    title: row.title,
    category: row.categories?.slug ?? "",
    description: row.description ?? "",
    location: row.location_text ?? row.locations?.city ?? "",
    workersRequired: row.quantity ?? 0,
    contractDuration: row.duration ?? "",
    startDate: row.start_date ?? "",
    status: row.status,
    source: row.source,
    createdAt: row.published_at ?? row.created_at,
  };
}

const CONTRACTOR_SELECT = "*, contractor_categories(categories(slug))";
const REQUIREMENT_SELECT = "*, categories(slug), locations(city), companies(name)";

export async function listContractors(): Promise<Contractor[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contractors")
    .select(CONTRACTOR_SELECT)
    .eq("status", "active")
    .order("verification_status", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) console.error("listContractors", error.message);
  return ((data ?? []) as unknown as ContractorWithCats[]).map(toContractor);
}

export async function getContractorById(id: string): Promise<Contractor | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("contractors").select(CONTRACTOR_SELECT).eq("id", id).maybeSingle();
  return data ? toContractor(data as unknown as ContractorWithCats) : null;
}

export async function listCompanies(): Promise<(Company & { openCount: number })[]> {
  const supabase = await createClient();
  const [{ data, error }, { data: reqs }] = await Promise.all([
    supabase.from("companies").select("*").eq("status", "active").order("created_at", { ascending: false }),
    supabase.from("requirements").select("company_id").eq("status", "published"),
  ]);
  if (error) console.error("listCompanies", error.message);
  const counts = new Map<string, number>();
  for (const r of reqs ?? []) counts.set(r.company_id, (counts.get(r.company_id) ?? 0) + 1);
  return (data ?? []).map((row) => ({ ...toCompany(row), openCount: counts.get(row.id) ?? 0 }));
}

export async function getCompanyById(id: string): Promise<Company | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("companies").select("*").eq("id", id).maybeSingle();
  return data ? toCompany(data) : null;
}

export async function listOpenRequirements(opts: { companyId?: string; limit?: number } = {}) {
  const supabase = await createClient();
  let q = supabase.from("requirements").select(REQUIREMENT_SELECT).eq("status", "published");
  if (opts.companyId) q = q.eq("company_id", opts.companyId);
  q = q.order("published_at", { ascending: false, nullsFirst: false });
  if (opts.limit) q = q.limit(opts.limit);
  const { data, error } = await q;
  if (error) console.error("listOpenRequirements", error.message);
  return ((data ?? []) as unknown as RequirementWithJoins[]).map(toRequirement);
}

export async function getRequirementById(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("requirements").select(REQUIREMENT_SELECT).eq("id", id).maybeSingle();
  return data ? toRequirement(data as unknown as RequirementWithJoins) : null;
}

/** UUID check so malformed ids 404 instead of erroring in Postgres. */
export function isUuid(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}
