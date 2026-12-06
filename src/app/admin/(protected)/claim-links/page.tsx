"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Building2, ExternalLink, Link2, RefreshCw, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SearchBar } from "@/components/ui/search-bar";
import { EmptyState, LoadingState } from "@/components/ui/states";
import { PageHeader } from "@/components/layout/page-parts";
import { ClaimLinkDialog, type ClaimTarget } from "@/components/admin/claim-link-dialog";
import { createClient } from "@/lib/supabase/client";
import { timeAgo } from "@/lib/format";
import { friendlyError } from "@/lib/errors";

/**
 * waiting  – sent, not used yet, still valid
 * used     – the owner claimed the listing with it
 * expired  – 14 days passed without being used
 * replaced – a newer link was made for the same listing
 * closed   – not used, but the listing got an owner another way (request, merge, other link)
 */
type LinkStatus = "waiting" | "used" | "expired" | "replaced" | "closed";
type Tab = "waiting" | "used" | "expired" | "all";

type Row = {
  id: string;
  kind: "company" | "contractor";
  listingId: string;
  listingName: string;
  listingCity: string | null;
  listingPhone: string | null;
  listingOwned: boolean;
  status: LinkStatus;
  createdAt: string;
  expiresAt: string;
  usedAt: string | null;
  usedBy: string | null;
};

const STATUS_STYLE: Record<LinkStatus, { label: string; className: string }> = {
  waiting: { label: "Waiting", className: "bg-amber-50 text-amber-800" },
  used: { label: "Used", className: "bg-moss-100 text-moss-800" },
  expired: { label: "Expired", className: "bg-red-50 text-red-700" },
  replaced: { label: "Replaced", className: "bg-paper text-ink-mute" },
  closed: { label: "Owner joined another way", className: "bg-paper text-ink-mute" },
};

function daysLeft(iso: string): string {
  const days = Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
  return days <= 1 ? "expires within a day" : `expires in ${days} days`;
}

/** Every claim link the team has created, so unanswered ones can be followed up. */
export default function AdminClaimLinksPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("waiting");
  const [q, setQ] = useState("");
  const [resend, setResend] = useState<ClaimTarget | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: invites, error: invitesError } = await supabase
      .from("claim_invites")
      .select("id, contractor_id, company_id, created_at, expires_at, used_at, used_by, revoked_at")
      .order("created_at", { ascending: false })
      .limit(1000);
    if (invitesError) {
      setError(friendlyError(invitesError, "Couldn't load claim links. Please retry."));
      setLoading(false);
      return;
    }
    const list = invites ?? [];
    const coIds = [...new Set(list.map((i) => i.company_id).filter((x): x is string => !!x))];
    const ctIds = [...new Set(list.map((i) => i.contractor_id).filter((x): x is string => !!x))];
    const userIds = [...new Set(list.map((i) => i.used_by).filter((x): x is string => !!x))];
    const [co, ct, pr] = await Promise.all([
      coIds.length ? supabase.from("companies").select("id, name, city, claimed_by, company_contacts(phone)").in("id", coIds) : Promise.resolve({ data: [] as never[] }),
      ctIds.length ? supabase.from("contractors").select("id, business_name, city, claimed_by, contractor_contacts(phone)").in("id", ctIds) : Promise.resolve({ data: [] as never[] }),
      userIds.length ? supabase.from("profiles").select("id, full_name, email").in("id", userIds) : Promise.resolve({ data: [] as never[] }),
    ]);
    type L = { name: string; city: string | null; owned: boolean; phone: string | null };
    const listings = new Map<string, L>();
    for (const c of (co.data ?? []) as unknown as { id: string; name: string; city: string | null; claimed_by: string | null; company_contacts: { phone: string | null } | null }[]) {
      listings.set(c.id, { name: c.name, city: c.city, owned: !!c.claimed_by, phone: c.company_contacts?.phone ?? null });
    }
    for (const c of (ct.data ?? []) as unknown as { id: string; business_name: string; city: string | null; claimed_by: string | null; contractor_contacts: { phone: string | null } | null }[]) {
      listings.set(c.id, { name: c.business_name, city: c.city, owned: !!c.claimed_by, phone: c.contractor_contacts?.phone ?? null });
    }
    const people = new Map(((pr.data ?? []) as { id: string; full_name: string | null; email: string | null }[]).map((p) => [p.id, p.full_name || p.email]));

    const now = Date.now();
    setRows(
      list.flatMap((i) => {
        const listingId = i.company_id ?? i.contractor_id;
        const l = listingId ? listings.get(listingId) : undefined;
        if (!listingId || !l) return []; // listing was deleted
        const status: LinkStatus = i.used_at
          ? "used"
          : i.revoked_at
            ? "replaced"
            : l.owned
              ? "closed"
              : new Date(i.expires_at).getTime() <= now
                ? "expired"
                : "waiting";
        return [{
          id: i.id,
          kind: i.company_id ? "company" : "contractor",
          listingId,
          listingName: l.name,
          listingCity: l.city,
          listingPhone: l.phone,
          listingOwned: l.owned,
          status,
          createdAt: i.created_at,
          expiresAt: i.expires_at,
          usedAt: i.used_at,
          usedBy: i.used_by ? (people.get(i.used_by) ?? null) : null,
        } satisfies Row];
      }),
    );
    setError(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const byTab = useMemo(() => {
    const query = q.trim().toLowerCase();
    const searched = rows.filter((r) => !query || `${r.listingName} ${r.listingCity ?? ""}`.toLowerCase().includes(query));
    // "Expired" lists each listing once (its latest link), and only while it still has no owner
    const latestPerListing = new Set<string>();
    const expired = searched.filter((r) => {
      if (latestPerListing.has(r.listingId)) return false;
      latestPerListing.add(r.listingId);
      return r.status === "expired";
    });
    return {
      waiting: searched.filter((r) => r.status === "waiting"),
      used: searched.filter((r) => r.status === "used"),
      expired,
      all: searched,
    };
  }, [rows, q]);

  const list = byTab[tab];

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Claim links"
        description="Every claim link you've created. Follow up on links that are still waiting, and send a new link when one has expired. Resending cancels the previous link."
      />

      <div><SearchBar value={q} onChange={setQ} placeholder="Search by business or city…" /></div>
      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="mt-4">
        <TabsList aria-label="Filter claim links">
          <TabsTrigger value="waiting">Waiting · {byTab.waiting.length}</TabsTrigger>
          <TabsTrigger value="used">Used · {byTab.used.length}</TabsTrigger>
          <TabsTrigger value="expired">Expired · {byTab.expired.length}</TabsTrigger>
          <TabsTrigger value="all">All · {byTab.all.length}</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="mt-6">
        {loading ? (
          <LoadingState label="Loading…" className="mt-4" />
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error} <button onClick={() => void load()} className="ml-2 font-semibold underline">Retry</button>
          </div>
        ) : list.length === 0 ? (
          <EmptyState
            icon={<Link2 className="h-6 w-6" />}
            title={tab === "waiting" ? "No links waiting" : tab === "expired" ? "No expired links" : tab === "used" ? "No links used yet" : "No claim links yet"}
            description={rows.length === 0 ? "Create one with the link button on a team-listed company or contractor." : undefined}
          />
        ) : (
          <ul className="space-y-2">
            {list.map((r) => {
              const style = STATUS_STYLE[r.status];
              const canResend = !r.listingOwned && (r.status === "waiting" || r.status === "expired");
              return (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-stone-200 bg-white p-4 shadow-sm">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700" aria-hidden="true">
                      {r.kind === "company" ? <Building2 size={18} /> : <Users size={18} />}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/${r.kind === "company" ? "companies" : "contractors"}/${r.listingId}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 font-semibold text-ink hover:text-brand-700"
                        >
                          {r.listingName} <ExternalLink size={13} aria-hidden="true" />
                        </Link>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.className}`}>{style.label}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-mute">
                        {[r.listingCity, r.kind === "company" ? "Company" : "Contractor"].filter(Boolean).join(" · ")} · sent {timeAgo(r.createdAt)}
                        {r.status === "waiting" && ` · ${daysLeft(r.expiresAt)}`}
                        {r.status === "used" && r.usedAt && ` · claimed ${timeAgo(r.usedAt)}${r.usedBy ? ` by ${r.usedBy}` : ""}`}
                      </p>
                    </div>
                  </div>
                  {canResend && (
                    <Button
                      variant={r.status === "expired" ? "accent" : "outline"}
                      size="sm"
                      onClick={() => setResend({ kind: r.kind, id: r.listingId, business_name: r.listingName, phone: r.listingPhone })}
                    >
                      <RefreshCw className="h-4 w-4" /> {r.status === "expired" ? "Send new link" : "Resend"}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <ClaimLinkDialog
        key={resend?.id ?? "none"}
        target={resend}
        onClose={() => {
          setResend(null);
          void load();
        }}
      />
    </div>
  );
}
