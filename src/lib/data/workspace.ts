/**
 * Dashboard reads for the signed-in company / contractor.
 */
import { createClient } from "@/lib/supabase/server";
import type { EnquiryStatus, RequirementStatus } from "@/lib/supabase/database.types";

export type InboxItem = {
  id: string;
  direction: "sent" | "received";
  counterpart: { name: string; href: string | null };
  about: { title: string; href: string | null };
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  /** Latest activity (original message or newest reply) */
  lastActivityAt: string;
  /** Newest reply text, if any */
  lastReply: { body: string; mine: boolean } | null;
  /** Has unread notifications for this enquiry */
  unread: boolean;
};

type EnquiryJoined = {
  id: string;
  initiated_by: string;
  message: string;
  status: EnquiryStatus;
  created_at: string;
  last_message_at: string | null;
  company_id: string | null;
  contractor_id: string | null;
  requirement_id: string | null;
  companies: { id: string; name: string } | null;
  contractors: { id: string; business_name: string } | null;
  requirements: { id: string; title: string } | null;
};

export async function listInbox(opts: { side: "company" | "contractor"; entityId: string; userId: string; limit?: number }): Promise<InboxItem[]> {
  const supabase = await createClient();
  let q = supabase
    .from("enquiries")
    .select(
      "id, initiated_by, message, status, created_at, last_message_at, company_id, contractor_id, requirement_id, companies(id, name), contractors(id, business_name), requirements(id, title)",
    )
    .eq(opts.side === "company" ? "company_id" : "contractor_id", opts.entityId)
    .order("last_message_at", { ascending: false, nullsFirst: false });
  if (opts.limit) q = q.limit(opts.limit);
  const { data, error } = await q;
  if (error) console.error("listInbox", error.message);
  const rows = (data ?? []) as unknown as EnquiryJoined[];
  const ids = rows.map((r) => r.id);

  // Latest reply per enquiry + unread notifications, in two small queries
  const [{ data: replies }, { data: unreadRows }] = ids.length
    ? await Promise.all([
        supabase.from("enquiry_messages").select("enquiry_id, body, sender_id, created_at").in("enquiry_id", ids).order("created_at", { ascending: false }).limit(500),
        supabase.from("notifications").select("entity_id").eq("user_id", opts.userId).eq("is_read", false).eq("entity_type", "enquiry").in("entity_id", ids),
      ])
    : [{ data: [] }, { data: [] }];
  const latest = new Map<string, { body: string; mine: boolean }>();
  for (const m of replies ?? []) if (!latest.has(m.enquiry_id)) latest.set(m.enquiry_id, { body: m.body, mine: m.sender_id === opts.userId });
  const unread = new Set((unreadRows ?? []).map((n) => n.entity_id));

  return rows.map((e) => {
    const counterpart =
      opts.side === "company"
        ? { name: e.contractors?.business_name ?? "Contractor", href: e.contractors ? `/contractors/${e.contractors.id}` : null }
        : { name: e.companies?.name ?? "Company", href: e.companies ? `/companies/${e.companies.id}` : null };
    return {
      id: e.id,
      direction: e.initiated_by === opts.userId ? "sent" : "received",
      counterpart,
      about: e.requirements
        ? { title: e.requirements.title, href: `/requirements/${e.requirements.id}` }
        : { title: "Direct enquiry", href: null },
      message: e.message,
      status: e.status,
      createdAt: e.created_at,
      lastActivityAt: e.last_message_at ?? e.created_at,
      lastReply: latest.get(e.id) ?? null,
      unread: unread.has(e.id),
    };
  });
}

export type ThreadMessage = { id: string; body: string; createdAt: string; mine: boolean; senderName: string };
export type Thread = {
  id: string;
  status: EnquiryStatus;
  createdAt: string;
  company: { id: string; name: string } | null;
  contractor: { id: string; name: string } | null;
  requirement: { id: string; title: string } | null;
  /** Which side the viewer is on (null for admin) */
  viewerSide: "company" | "contractor" | null;
  messages: ThreadMessage[];
};

/** One enquiry with its full conversation. RLS returns nothing to outsiders. */
export async function getThread(enquiryId: string, viewer: { userId: string; side: "company" | "contractor" | null }): Promise<Thread | null> {
  const supabase = await createClient();
  const { data: e } = await supabase
    .from("enquiries")
    .select("id, initiated_by, message, status, created_at, companies(id, name, claimed_by), contractors(id, business_name, claimed_by), requirements(id, title)")
    .eq("id", enquiryId)
    .maybeSingle();
  if (!e) return null;
  const row = e as unknown as {
    id: string;
    initiated_by: string;
    message: string;
    status: EnquiryStatus;
    created_at: string;
    companies: { id: string; name: string; claimed_by: string | null } | null;
    contractors: { id: string; business_name: string; claimed_by: string | null } | null;
    requirements: { id: string; title: string } | null;
  };
  const { data: msgs } = await supabase
    .from("enquiry_messages")
    .select("id, body, sender_id, created_at")
    .eq("enquiry_id", enquiryId)
    .order("created_at", { ascending: true });

  const companyName = row.companies?.name ?? "Company";
  const contractorName = row.contractors?.business_name ?? "Contractor";
  const nameFor = (uid: string) =>
    uid === row.contractors?.claimed_by ? contractorName : uid === row.companies?.claimed_by ? companyName : "WorkBridge";

  return {
    id: row.id,
    status: row.status,
    createdAt: row.created_at,
    company: row.companies ? { id: row.companies.id, name: companyName } : null,
    contractor: row.contractors ? { id: row.contractors.id, name: contractorName } : null,
    requirement: row.requirements,
    viewerSide: viewer.side,
    messages: [
      { id: `${row.id}-original`, body: row.message, createdAt: row.created_at, mine: row.initiated_by === viewer.userId, senderName: nameFor(row.initiated_by) },
      ...(msgs ?? []).map((m) => ({ id: m.id, body: m.body, createdAt: m.created_at, mine: m.sender_id === viewer.userId, senderName: nameFor(m.sender_id) })),
    ],
  };
}

export type MyRequirement = {
  id: string;
  title: string;
  category: string;
  location: string;
  workers: number;
  duration: string;
  startDate: string | null;
  status: RequirementStatus;
  createdAt: string;
  enquiryCount: number;
};

export async function listMyRequirements(companyId: string): Promise<MyRequirement[]> {
  const supabase = await createClient();
  const [{ data, error }, { data: enq }] = await Promise.all([
    supabase
      .from("requirements")
      .select("id, title, location_text, quantity, duration, start_date, status, created_at, categories(slug)")
      .eq("company_id", companyId)
      .order("created_at", { ascending: false }),
    supabase.from("enquiries").select("requirement_id").eq("company_id", companyId).not("requirement_id", "is", null),
  ]);
  if (error) console.error("listMyRequirements", error.message);
  const counts = new Map<string, number>();
  for (const e of enq ?? []) if (e.requirement_id) counts.set(e.requirement_id, (counts.get(e.requirement_id) ?? 0) + 1);

  type Row = {
    id: string;
    title: string;
    location_text: string | null;
    quantity: number | null;
    duration: string | null;
    start_date: string | null;
    status: RequirementStatus;
    created_at: string;
    categories: { slug: string } | null;
  };
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: r.id,
    title: r.title,
    category: r.categories?.slug ?? "",
    location: r.location_text ?? "",
    workers: r.quantity ?? 0,
    duration: r.duration ?? "",
    startDate: r.start_date,
    status: r.status,
    createdAt: r.created_at,
    enquiryCount: counts.get(r.id) ?? 0,
  }));
}
