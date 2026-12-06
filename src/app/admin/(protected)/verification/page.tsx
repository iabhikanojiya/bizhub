"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Building2, Clock, ExternalLink, Phone, ShieldX, UserRound, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { EmptyState, LoadingState } from "@/components/ui/states";
import { PageHeader } from "@/components/layout/page-parts";
import { VerifiedBadge } from "@/components/badges";
import { OriginBadge, originOf } from "@/components/admin/listing-origin";
import { createClient } from "@/lib/supabase/client";
import { timeAgo } from "@/lib/format";
import type { VerificationStatus } from "@/lib/supabase/database.types";
import { friendlyError } from "@/lib/errors";

type Contact = { contact_name: string | null; phone: string | null; email: string | null } | null;
type Item = {
  id: string;
  table: "companies" | "contractors";
  kind: "Company" | "Contractor";
  name: string;
  city: string | null;
  detail: string | null;
  gst: string | null;
  status: VerificationStatus;
  requestedAt: string | null;
  note: string | null;
  owned: boolean;
  claimed_by: string | null;
  created_by: string | null;
  claimed_at: string | null;
  contact: Contact;
  createdAt: string;
};

type Tab = "pending" | "unverified" | "verified";

const GSTIN = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export default function AdminVerificationPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("pending");
  const [busy, setBusy] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<Item | null>(null);
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const [co, ct] = await Promise.all([
      supabase
        .from("companies")
        .select("id, name, city, industry, gst, verification_status, verification_requested_at, verification_note, claimed_by, claimed_at, created_by, created_at, company_contacts(contact_name, phone, email)"),
      supabase
        .from("contractors")
        .select(
          "id, business_name, city, worker_capacity, gst, verification_status, verification_requested_at, verification_note, claimed_by, claimed_at, created_by, created_at, contractor_contacts(contact_name, phone, email)",
        ),
    ]);
    if (co.error || ct.error) {
      setError((co.error ?? ct.error)!.message);
      setLoading(false);
      return;
    }
    type CoRow = {
      id: string; name: string; city: string | null; industry: string | null; gst: string | null; verification_status: VerificationStatus;
      verification_requested_at: string | null; verification_note: string | null; claimed_by: string | null; claimed_at: string | null; created_by: string | null;
      created_at: string; company_contacts: Contact;
    };
    type CtRow = Omit<CoRow, "name" | "industry" | "company_contacts"> & { business_name: string; worker_capacity: number | null; contractor_contacts: Contact };
    const all: Item[] = [
      ...((co.data ?? []) as unknown as CoRow[]).map((r) => ({
        id: r.id, table: "companies" as const, kind: "Company" as const, name: r.name, city: r.city, detail: r.industry, gst: r.gst,
        status: r.verification_status, requestedAt: r.verification_requested_at, note: r.verification_note, owned: !!r.claimed_by,
        claimed_by: r.claimed_by, created_by: r.created_by, claimed_at: r.claimed_at, contact: r.company_contacts, createdAt: r.created_at,
      })),
      ...((ct.data ?? []) as unknown as CtRow[]).map((r) => ({
        id: r.id, table: "contractors" as const, kind: "Contractor" as const, name: r.business_name, city: r.city,
        detail: r.worker_capacity ? `Up to ${r.worker_capacity} workers` : null, gst: r.gst, status: r.verification_status,
        requestedAt: r.verification_requested_at, note: r.verification_note, owned: !!r.claimed_by,
        claimed_by: r.claimed_by, created_by: r.created_by, claimed_at: r.claimed_at, contact: r.contractor_contacts, createdAt: r.created_at,
      })),
    ];
    setItems(all);
    setError(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    // Initial load from Supabase; state updates happen after the request resolves
    void Promise.resolve().then(load);
  }, [load]);

  const byTab = useMemo(() => {
    // Pending = an owner asked for review. Team-listed profiles have no owner, so they
    // never sit in the queue; the admin verifies them directly from "Not verified".
    const pending = items
      .filter((i) => i.status === "pending" && i.owned)
      .sort((a, b) => (a.requestedAt ?? a.createdAt).localeCompare(b.requestedAt ?? b.createdAt)); // oldest request first
    const unverified = items
      .filter((i) => i.status === "unverified" || (i.status === "pending" && !i.owned))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const verified = items.filter((i) => i.status === "verified").sort((a, b) => a.name.localeCompare(b.name));
    return { pending, unverified, verified };
  }, [items]);

  async function setStatus(item: Item, status: VerificationStatus, note: string | null) {
    setBusy(item.id);
    const supabase = createClient();
    const { error } = await supabase.from(item.table).update({ verification_status: status, verification_note: note }).eq("id", item.id);
    setBusy(null);
    if (error) {
      toast.error(friendlyError(error));
      return false;
    }
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, status, note } : i)));
    toast.success(status === "verified" ? `${item.name} is now verified` : `${item.name} marked not verified`);
    return true;
  }

  const list = byTab[tab];

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Verification"
        description="Businesses request verification when they finish setup or from their dashboard. Check the GST number and business details, then approve or reject with a reason the owner will see."
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList aria-label="Filter by verification status">
          <TabsTrigger value="pending">Pending · {byTab.pending.length}</TabsTrigger>
          <TabsTrigger value="unverified">Not verified · {byTab.unverified.length}</TabsTrigger>
          <TabsTrigger value="verified">Verified · {byTab.verified.length}</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="mt-6">
        {loading ? (
        <LoadingState label="Loading…" className="mt-4" />
      ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}{" "}
            <button onClick={() => void load()} className="ml-2 font-semibold underline">
              Retry
            </button>
          </div>
        ) : list.length === 0 ? (
          <EmptyState
            icon={<BadgeCheck className="h-6 w-6" />}
            title={tab === "pending" ? "No pending requests" : tab === "verified" ? "No verified businesses yet" : "Everyone has been reviewed"}
            description={tab === "pending" ? "New requests appear here when businesses finish setup or ask from their dashboard." : undefined}
          />
        ) : (
          <ul className="space-y-3">
            {list.map((item) => {
              const gstValid = item.gst ? GSTIN.test(item.gst) : false;
              return (
                <li key={`${item.table}-${item.id}`} className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700" aria-hidden="true">
                        {item.kind === "Company" ? <Building2 size={20} /> : <Users size={20} />}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/${item.table}/${item.id}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 font-display text-lg font-semibold tracking-tight text-ink hover:text-brand-700"
                          >
                            {item.name} <ExternalLink size={14} aria-hidden="true" />
                          </Link>
                          <span className="rounded-full bg-paper px-2.5 py-0.5 text-xs font-semibold text-ink-soft">{item.kind}</span>
                          {item.owned || item.status === "verified" ? (
                            <VerifiedBadge status={item.status} />
                          ) : (
                            <span className="rounded-full border border-stone-200 px-2.5 py-0.5 text-xs font-semibold text-ink-mute">Added by you · verify directly</span>
                          )}
                          <OriginBadge row={item} />
                        </div>
                        <p className="mt-1 text-sm text-ink-mute">
                          {[item.city, item.detail].filter(Boolean).join(" · ") || "No details"}
                          {originOf(item) === "claimed" && item.claimed_at && (
                            <span className="ml-2 text-moss-800">· claimed {timeAgo(item.claimed_at)}</span>
                          )}
                          {item.status === "pending" && item.requestedAt && (
                            <span className="ml-2 inline-flex items-center gap-1 text-brand-700">
                              <Clock size={13} aria-hidden="true" /> requested {timeAgo(item.requestedAt)}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 gap-2">
                      {item.status !== "verified" && (
                        <Button variant="success" size="sm" disabled={busy === item.id} onClick={() => void setStatus(item, "verified", null)}>
                          <BadgeCheck /> Approve
                        </Button>
                      )}
                      {item.status === "pending" && item.owned && (
                        <Button variant="outline" size="sm" disabled={busy === item.id} onClick={() => { setRejecting(item); setReason(""); }}>
                          <ShieldX /> Reject
                        </Button>
                      )}
                      {item.status === "verified" && (
                        <Button variant="outline" size="sm" disabled={busy === item.id} onClick={() => { setRejecting(item); setReason(""); }}>
                          <ShieldX /> Revoke
                        </Button>
                      )}
                    </div>
                  </div>

                  <dl className="mt-4 grid gap-3 rounded-2xl bg-paper p-4 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-ink-mute">GST number</dt>
                      <dd className="mt-0.5 font-mono font-semibold text-ink">
                        {item.gst ?? <span className="font-sans font-normal text-ink-mute">Not provided</span>}
                        {item.gst && !gstValid && <span className="ml-2 font-sans text-xs font-semibold text-red-700">invalid format</span>}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-mute">Contact person</dt>
                      <dd className="mt-0.5 flex items-center gap-1.5 font-semibold text-ink">
                        <UserRound size={14} aria-hidden="true" /> {item.contact?.contact_name ?? "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-mute">Phone / email</dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        {item.contact?.phone ? (
                          <a href={`tel:${item.contact.phone}`} className="inline-flex items-center gap-1.5 hover:text-brand-700">
                            <Phone size={14} aria-hidden="true" /> {item.contact.phone}
                          </a>
                        ) : (
                          "—"
                        )}
                        {item.contact?.email && <span className="block truncate text-xs font-normal text-ink-mute">{item.contact.email}</span>}
                      </dd>
                    </div>
                  </dl>

                  {item.note && item.status !== "verified" && (
                    <p className="mt-3 text-sm text-ink-soft">
                      <span className="font-semibold text-ink">Last note to owner:</span> {item.note}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Dialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{rejecting?.status === "verified" ? "Revoke verification" : "Reject verification request"}</DialogTitle>
            <DialogDescription>
              {rejecting?.name} will be marked not verified. The owner sees your reason in their dashboard and can request again.
            </DialogDescription>
          </DialogHeader>
          <Field label="Reason for the owner" required hint="e.g. GST number doesn't match the business name — please check and resubmit.">
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} maxLength={500} />
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejecting(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={reason.trim().length < 5 || busy === rejecting?.id}
              onClick={async () => {
                if (!rejecting) return;
                const ok = await setStatus(rejecting, "unverified", reason.trim());
                if (ok) setRejecting(null);
              }}
            >
              {rejecting?.status === "verified" ? "Revoke" : "Reject request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
