"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCheck, Mail, MailOpen, Phone, Reply, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/states";
import { PageHeader } from "@/components/layout/page-parts";
import { createClient } from "@/lib/supabase/client";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { friendlyError } from "@/lib/errors";
import { LogoLoader } from "@/components/ui/logo-loader";

type Status = "new" | "read" | "handled";
type Message = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  sender_role: string;
  subject: string;
  message: string;
  status: Status;
  user_id: string | null;
  created_at: string;
};

const ROLE_LABEL: Record<string, string> = { company: "Company", contractor: "Contractor", other: "Other" };

export default function AdminMessagesPage() {
  const [rows, setRows] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"open" | Status | "all">("open");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await createClient()
      .from("contact_messages")
      .select("id, name, email, phone, sender_role, subject, message, status, user_id, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) setError(friendlyError(error, "Couldn\'t load this page. Please retry."));
    else {
      setRows((data ?? []) as Message[]);
      setError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const counts = useMemo(
    () => ({
      open: rows.filter((r) => r.status !== "handled").length,
      new: rows.filter((r) => r.status === "new").length,
      handled: rows.filter((r) => r.status === "handled").length,
    }),
    [rows],
  );
  const list = useMemo(() => {
    if (tab === "all") return rows;
    if (tab === "open") return rows.filter((r) => r.status !== "handled");
    return rows.filter((r) => r.status === tab);
  }, [rows, tab]);

  async function setStatus(m: Message, status: Status) {
    setBusy(m.id);
    const { error } = await createClient().from("contact_messages").update({ status }).eq("id", m.id);
    setBusy(null);
    if (error) return toast.error(friendlyError(error));
    setRows((prev) => prev.map((r) => (r.id === m.id ? { ...r, status } : r)));
    if (status === "handled") toast.success("Marked as handled");
  }

  async function remove(m: Message) {
    if (!window.confirm(`Delete the message from ${m.name}? This can't be undone.`)) return;
    setBusy(m.id);
    const { error } = await createClient().from("contact_messages").delete().eq("id", m.id);
    setBusy(null);
    if (error) return toast.error(friendlyError(error));
    setRows((prev) => prev.filter((r) => r.id !== m.id));
    toast.success("Message deleted");
  }

  return (
    <div>
      <PageHeader
        eyebrow="Admin"
        title="Messages"
        description="Messages sent from the Contact page. Reply by email or phone, then mark them handled."
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList aria-label="Filter messages">
          <TabsTrigger value="open">Open · {counts.open}</TabsTrigger>
          <TabsTrigger value="new">New · {counts.new}</TabsTrigger>
          <TabsTrigger value="handled">Handled · {counts.handled}</TabsTrigger>
          <TabsTrigger value="all">All · {rows.length}</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="mt-6">
        {loading ? (
        <div className="flex justify-center py-16"><LogoLoader label="Loading…" showLabel /></div>
      ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}{" "}
            <button onClick={() => void load()} className="ml-2 font-semibold underline">
              Retry
            </button>
          </div>
        ) : list.length === 0 ? (
          <EmptyState
            icon={<Mail className="h-6 w-6" />}
            title={tab === "handled" ? "Nothing handled yet" : "No messages here"}
            description="Messages people send from the Contact page appear here."
          />
        ) : (
          <ul className="space-y-3">
            {list.map((m) => (
              <li
                key={m.id}
                className={cn(
                  "rounded-3xl border bg-white p-5 shadow-sm",
                  m.status === "new" ? "border-brand-200 ring-1 ring-brand-100" : "border-stone-200",
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {m.status === "new" && <span className="h-2 w-2 rounded-full bg-brand-600" aria-label="New" />}
                      <p className="font-display text-lg font-semibold tracking-tight text-ink">{m.subject}</p>
                      <span className="rounded-full bg-paper px-2.5 py-0.5 text-xs font-semibold text-ink-soft">{ROLE_LABEL[m.sender_role] ?? "Other"}</span>
                      {m.user_id && <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">Signed-in user</span>}
                      {m.status === "handled" && (
                        <span className="rounded-full bg-moss-100 px-2.5 py-0.5 text-xs font-semibold text-moss-800">Handled</span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-ink-mute">
                      <span className="font-semibold text-ink">{m.name}</span> · <time dateTime={m.created_at}>{timeAgo(m.created_at)}</time>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="accent" size="sm" asChild>
                      <a
                        href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}
                        onClick={() => m.status === "new" && void setStatus(m, "read")}
                      >
                        <Reply /> Reply
                      </a>
                    </Button>
                    {m.status !== "handled" ? (
                      <Button variant="outline" size="sm" disabled={busy === m.id} onClick={() => void setStatus(m, "handled")}>
                        <CheckCheck /> Mark handled
                      </Button>
                    ) : (
                      <Button variant="outline" size="sm" disabled={busy === m.id} onClick={() => void setStatus(m, "read")}>
                        <MailOpen /> Reopen
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" aria-label={`Delete message from ${m.name}`} disabled={busy === m.id} onClick={() => void remove(m)}>
                      <Trash2 />
                    </Button>
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-line rounded-2xl bg-paper p-4 text-[15px] leading-relaxed text-ink-soft">{m.message}</p>

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <a href={`mailto:${m.email}`} className="inline-flex items-center gap-1.5 font-medium text-brand-700 hover:underline">
                    <Mail size={15} aria-hidden="true" /> {m.email}
                  </a>
                  {m.phone && (
                    <a href={`tel:${m.phone}`} className="inline-flex items-center gap-1.5 font-medium text-brand-700 hover:underline">
                      <Phone size={15} aria-hidden="true" /> {m.phone}
                    </a>
                  )}
                  {m.status === "new" && (
                    <button type="button" onClick={() => void setStatus(m, "read")} className="text-ink-mute hover:text-ink">
                      Mark as read
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
