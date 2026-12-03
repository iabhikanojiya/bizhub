import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

type Company = Database["public"]["Tables"]["companies"]["Row"];
type Contractor = Database["public"]["Tables"]["contractors"]["Row"];
type Requirement = Database["public"]["Tables"]["requirements"]["Row"];
type Enquiry = Database["public"]["Tables"]["enquiries"]["Row"];

// Get company owned by current user (claimed_by)
export async function getCompanyForUser(userId: string): Promise<Company | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("companies")
    .select("*")
    .eq("claimed_by", userId)
    .limit(1)
    .maybeSingle();
  if (error) {
    console.error("getCompanyForUser error", error.message);
    return null;
  }
  return data;
}

export async function getContractorForUser(userId: string): Promise<Contractor | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contractors")
    .select("*")
    .eq("claimed_by", userId)
    .limit(1)
    .maybeSingle();
  if (error) {
    console.error("getContractorForUser error", error.message);
    return null;
  }
  return data;
}

export async function getRequirementsForCompany(companyId: string): Promise<Requirement[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requirements")
    .select("*")
    .eq("company_id", companyId)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("getRequirementsForCompany error", error.message);
    return [];
  }
  return data as Requirement[];
}

export async function getPublishedRequirements(limit = 50): Promise<Requirement[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requirements")
    .select("*")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(limit);
  if (error) {
    console.error("getPublishedRequirements error", error.message);
    return [];
  }
  return data as Requirement[];
}

export async function getEnquiriesForCompany(companyId: string): Promise<Enquiry[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("enquiries")
    .select("*")
    .eq("company_id", companyId)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("getEnquiriesForCompany error", error.message);
    return [];
  }
  return data as Enquiry[];
}

export async function getEnquiriesForContractor(contractorId: string): Promise<Enquiry[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("enquiries")
    .select("*")
    .eq("contractor_id", contractorId)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("getEnquiriesForContractor error", error.message);
    return [];
  }
  return data as Enquiry[];
}

export async function getEnquiriesByUser(userId: string): Promise<Enquiry[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("enquiries")
    .select("*")
    .eq("initiated_by", userId)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("getEnquiriesByUser error", error.message);
    return [];
  }
  return data as Enquiry[];
}
