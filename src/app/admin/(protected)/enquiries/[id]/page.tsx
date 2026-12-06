import { notFound } from "next/navigation";
import { ThreadView } from "@/components/workspace/thread-view";
import { UnclaimedEnquiryBanner } from "@/components/admin/unclaimed-enquiry-banner";
import type { ClaimTarget } from "@/components/admin/claim-link-dialog";
import { requireRole } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { getThread } from "@/lib/data/workspace";
import { isUuid } from "@/lib/data/marketplace";

export const metadata = { title: "Enquiry" };

type Side = { id: string; name: string; claimed_by: string | null; phone: string | null } | null;

/** The receiving listing, when nobody has claimed it yet (the sender always owns theirs). */
async function unclaimedRecipient(enquiryId: string): Promise<ClaimTarget | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("enquiries")
    .select("initiated_by, companies(id, name, claimed_by, company_contacts(phone)), contractors(id, name:business_name, claimed_by, contractor_contacts(phone))")
    .eq("id", enquiryId)
    .maybeSingle();
  if (!data) return null;
  const row = data as unknown as {
    initiated_by: string;
    companies: (Omit<NonNullable<Side>, "phone"> & { company_contacts: { phone: string | null } | null }) | null;
    contractors: (Omit<NonNullable<Side>, "phone"> & { contractor_contacts: { phone: string | null } | null }) | null;
  };
  const ct = row.contractors;
  const co = row.companies;
  if (ct && !ct.claimed_by) return { kind: "contractor", id: ct.id, business_name: ct.name, phone: ct.contractor_contacts?.phone ?? null };
  if (co && !co.claimed_by) return { kind: "company", id: co.id, business_name: co.name, phone: co.company_contacts?.phone ?? null };
  return null;
}

export default async function AdminEnquiryThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { user } = await requireRole("admin");
  const [thread, recipient] = await Promise.all([getThread(id, { userId: user.id, side: null }), unclaimedRecipient(id)]);
  if (!thread) notFound();
  return (
    <>
      {recipient && <UnclaimedEnquiryBanner target={recipient} />}
      <ThreadView thread={thread} backHref="/admin/enquiries" readOnly />
    </>
  );
}
