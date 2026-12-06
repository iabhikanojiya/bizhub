"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Building2, Check, ClipboardList, ExternalLink, Phone, UserRound, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState, LoadingState } from "@/components/ui/states";
import { PageHeader } from "@/components/layout/page-parts";
import { createClient } from "@/lib/supabase/client";
import { timeAgo } from "@/lib/format";
import { friendlyError } from "@/lib/errors";

type Status = "pending" | "approved" | "rejected" | "cancelled";
type Claim = {
  id: string;
  kind: "company" | "contractor";
  listingId: string;
  listingName: string;
  listingCity: string | null;
  /** Phone the team has on the listing, to compare with the one the claimant gave */
  listingPhone: string | null;
  listingOwned: boolean;
  claimantName: string | null;
  claimantEmail: string | null;
  phone: string;
  status: Status;
  createdAt: string;
};

type Tab = "pending" | "approved" | "rejected";

const digits = (p: string | null) => (p ?? "").replace(/\D/g, "").slice(-10);

/**
 * Requests from new users who said "this is my business" during signup. Call the
 * claimant, then approve to hand them the team-added listing, or reject.
 */
export default function AdminClaimsPage() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("pending");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: rows, error: claimsError } = await supabase
      .from("profile_claims")
      .select("id, profile_type, profile_id, claimant_user_id, phone, status, created_at")
      .neq("status", "cancelled")
      .order("created_at", { ascending: false })
      .limit(300);
    if (claimsError) {
      setError(friendlyError(claimsError, "Couldn't load claim requests. Please retry."));
      setLoading(false);
      return;
    }
    const list = rows ?? [];
    const ids = (kind: string) => [...new Set(list.filter((r) => r.profile_type === kind).map((r) => r.profile_id))];
    const people = [...new Set(list.map((r) => r.claimant_user_id))];
    const [co, ct, pr] = await Promise.all([
      ids("company").length
        ? supabase.from("companies").select("id, name, city, claimed_by, company_contacts(phone)").in("id", ids("company"))
        : Promise.resolve({ data: [] as never[] }),
      ids("contractor").length
        ? supabase.from("contractors").select("id, business_name, city, claimed_by, contractor_contacts(phone)").in("id", ids("contractor"))
        : Promise.resolve({ data: [] as never[] }),
      people.length ? supabase.from("profiles").select("id, full_name, email").in("id", people) : Promise.resolve({ data: [] as never[] }),
    ]);
    type L = { name: string; city: string | null; owned: boolean; phone: string | null };
    const listings = new Map<string, L>();
    for (const c of (co.data ?? []) as unknown as { id: string; name: string; city: string | null; claimed_by: string | null; company_contacts: { phone: string | null } | null }[]) {
      listings.set(c.id, { name: c.name, city: c.city, owned: !!c.claimed_by, phone: c.company_contacts?.phone ?? null });
    }
    for (const c of (ct.data ?? []) as unknown as { id: string; business_name: string; city: string | null; claimed_by: string | null; contractor_contacts: { phone: string | null } | null }[]) {
      listings.set(c.id, { name: c.business_name, city: c.city, owned: !!c.claimed_by, phone: c.contractor_contacts?.phone ?? null });
    }
    const profiles = new Map(((pr.data ?? []) as { id: string; full_name: string | null; email: string | null }[]).map((p) => [p.id, p]));

    setClaims(
      list.map((r) => {
        const l = listings.get(r.profile_id);
        const p = profiles.get(r.claimant_user_id);
        return {
          id: r.id,
          kind: r.profile_type as Claim["kind"],
          listingId: r.profile_id,
          listingName: l?.name ?? "Deleted listing",
          listingCity: l?.city ?? null,
          listingPhone: l?.phone ?? null,
          listingOwned: l?.owned ?? false,
          claimantName: p?.full_name ?? null,
          claimantEmail: p?.email ?? null,
          phone: r.phone,
          status: r.status as Status,
          createdAt: r.created_at,
        };
      }),
    );
    setError(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const byTab = useMemo(
    () => ({
      pending: claims.filter((c) => c.status === "pending").sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      approved: claims.filter((c) => c.status === "approved"),
      rejected: claims.filter((c) => c.status === "rejected"),
    }),
    [claims],
  );

  async function decide(claim: Claim, approve: boolean) {
    setBusy(claim.id);
    const supabase = createClient();
    const { error } = approve
      ? await supabase.rpc("approve_listing_claim", { p_claim_id: claim.id })
      : await supabase.rpc("reject_listing_claim", { p_claim_id: claim.id });
    setBusy(null);
    if (error) {
      toast.error(friendlyError(error));
      return;
    }
    toast.success(approve ? `${claim.listingName} now belongs to ${claim.claimantName ?? claim.claimantEmail ?? "the claimant"}` : "Request rejected");
    void load();
  }

  const list = byTab[tab];

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Claim requests"
        description="People who said a team-added listing is their business when they signed up. Call them to confirm, then approve to link the listing to their account."
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList aria-label="Filter claim requests">
          <TabsTrigger value="pending">Pending · {byTab.pending.length}</TabsTrigger>
          <TabsTrigger value="approved">Approved · {byTab.approved.length}</TabsTrigger>
          <TabsTrigger value="rejected">Rejected · {byTab.rejected.length}</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="mt-6">
        {loading ? (
          <LoadingState label="Loading…" className="mt-4" />
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}{" "}
            <button onClick={() => void load()} className="ml-2 font-semibold underline">Retry</button>
          </div>
        ) : list.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="h-6 w-6" />}
            title={tab === "pending" ? "No pending requests" : "Nothing here yet"}
            description={tab === "pending" ? "When someone signing up says a team-added listing is theirs, it appears here." : undefined}
          />
        ) : (
          <ul className="space-y-3">
            {list.map((c) => {
              const phoneMatches = !!c.listingPhone && digits(c.listingPhone) === digits(c.phone);
              return (
                <li key={c.id} className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700" aria-hidden="true">
                        {c.kind === "company" ? <Building2 size={20} /> : <Users size={20} />}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/${c.kind === "company" ? "companies" : "contractors"}/${c.listingId}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 font-display text-lg font-semibold tracking-tight text-ink hover:text-brand-700"
                          >
                            {c.listingName} <ExternalLink size={14} aria-hidden="true" />
                          </Link>
                          <span className="rounded-full bg-paper px-2.5 py-0.5 text-xs font-semibold capitalize text-ink-soft">{c.kind}</span>
                          {c.status === "pending" && c.listingOwned && (
                            <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700">Already has an owner</span>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-ink-mute">
                          {c.listingCity ?? "—"} · requested {timeAgo(c.createdAt)}
                        </p>
                      </div>
                    </div>

                    {c.status === "pending" && (
                      <div className="flex shrink-0 gap-2">
                        <Button variant="success" size="sm" disabled={busy === c.id || c.listingOwned} onClick={() => void decide(c, true)}>
                          <Check /> Approve
                        </Button>
                        <Button variant="outline" size="sm" disabled={busy === c.id} onClick={() => void decide(c, false)}>
                          <X /> Reject
                        </Button>
                      </div>
                    )}
                  </div>

                  <dl className="mt-4 grid gap-3 rounded-2xl bg-paper p-4 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-ink-mute">Claimed by</dt>
                      <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-ink">
                        <UserRound size={14} aria-hidden="true" /> {c.claimantName ?? "—"}
                      </dd>
                      {c.claimantEmail && <dd className="truncate text-xs text-ink-mute">{c.claimantEmail}</dd>}
                    </div>
                    <div>
                      <dt className="text-ink-mute">Their phone</dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1.5 hover:text-brand-700">
                          <Phone size={14} aria-hidden="true" /> {c.phone}
                        </a>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-mute">Phone on the listing</dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        {c.listingPhone ?? <span className="font-normal text-ink-mute">Not on file</span>}
                        {c.listingPhone && (
                          <span className={`ml-2 text-xs font-semibold ${phoneMatches ? "text-moss-800" : "text-amber-700"}`}>
                            {phoneMatches ? "matches" : "different"}
                          </span>
                        )}
                      </dd>
                    </div>
                  </dl>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
