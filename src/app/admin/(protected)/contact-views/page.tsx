"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Eye } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/states";
import { PageHeader } from "@/components/layout/page-parts";
import { createClient } from "@/lib/supabase/client";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { friendlyError } from "@/lib/errors";
import { LogoLoader } from "@/components/ui/logo-loader";

const DAILY_LIMIT = 20; // keep in sync with contact_for() in the database

type Row = {
  viewer_id: string;
  email: string | null;
  role: string | null;
  business_name: string | null;
  last_24h: number;
  in_period: number;
  last_view_at: string;
};

const ROLE_LABEL: Record<string, string> = { company: "Company", contractor: "Contractor", admin: "Admin" };

export default function AdminContactViewsPage() {
  const [days, setDays] = useState<"1" | "7" | "30">("7");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (d: string) => {
    setLoading(true);
    const { data, error } = await createClient().rpc("admin_contact_view_stats", { p_days: Number(d) });
    if (error) setError(friendlyError(error, "Couldn\'t load this page. Please retry."));
    else {
      setRows((data ?? []) as Row[]);
      setError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => load(days));
  }, [days, load]);

  const atLimit = rows.filter((r) => Number(r.last_24h) >= DAILY_LIMIT).length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="Contact views"
        description={`Who is revealing businesses' phone numbers and emails. Each account can reveal ${DAILY_LIMIT} new contacts per 24 hours; repeat views and businesses they have an enquiry with don't count. Accounts that keep hitting the limit may be collecting numbers.`}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={days} onValueChange={(v) => setDays(v as typeof days)}>
          <TabsList>
            <TabsTrigger value="1">Last 24 hours</TabsTrigger>
            <TabsTrigger value="7">Last 7 days</TabsTrigger>
            <TabsTrigger value="30">Last 30 days</TabsTrigger>
          </TabsList>
        </Tabs>
        {atLimit > 0 && (
          <p className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-800">
            <AlertTriangle size={15} aria-hidden="true" /> {atLimit} {atLimit === 1 ? "account" : "accounts"} at today&apos;s limit
          </p>
        )}
      </div>

      {error ? (
        <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>
      ) : loading ? (
        <div className="flex justify-center py-16"><LogoLoader label="Loading contact views…" showLabel /></div>
      ) : rows.length === 0 ? (
        <EmptyState icon={<Eye className="h-6 w-6" />} title="No contacts revealed in this period" description="Reveals appear here as members open businesses' contact details." />
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-paper text-xs font-bold uppercase tracking-wider text-ink-mute">
              <tr>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Last 24 h</th>
                <th className="px-4 py-3 text-right">In period</th>
                <th className="px-4 py-3">Last reveal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((r) => {
                const hot = Number(r.last_24h) >= DAILY_LIMIT;
                return (
                  <tr key={r.viewer_id} className={cn(hot && "bg-amber-50/60")}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{r.business_name ?? "No business yet"}</p>
                      <p className="text-xs text-ink-mute">{r.email ?? r.viewer_id}</p>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{ROLE_LABEL[r.role ?? ""] ?? "—"}</td>
                    <td className={cn("px-4 py-3 text-right font-semibold", hot ? "text-amber-800" : "text-ink")}>
                      {r.last_24h} / {DAILY_LIMIT}
                    </td>
                    <td className="px-4 py-3 text-right text-ink">{r.in_period}</td>
                    <td className="px-4 py-3 text-ink-soft">{timeAgo(r.last_view_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
