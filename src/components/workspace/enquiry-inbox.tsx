"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Inbox, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EnquiryStatusBadge } from "@/components/badges";
import { EmptyState } from "@/components/ui/states";
import { timeAgo } from "@/lib/format";
import { updateEnquiryStatus } from "@/lib/actions/workspace";
import type { InboxItem } from "@/lib/data/workspace";
import type { EnquiryStatus } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<EnquiryStatus, string> = {
  new: "New",
  contacted: "Contacted",
  in_progress: "In progress",
  closed: "Closed",
};

export function StatusControl({ item }: { item: Pick<InboxItem, "id" | "status"> }) {
  const [status, setStatus] = useState<EnquiryStatus>(item.status);
  const [pending, start] = useTransition();
  return (
    <Select
      value={status}
      disabled={pending}
      onValueChange={(v) => {
        const next = v as EnquiryStatus;
        const prev = status;
        setStatus(next);
        start(async () => {
          const res = await updateEnquiryStatus(item.id, next);
          if (!res.ok) {
            setStatus(prev);
            toast.error(res.message);
          } else toast.success(`Marked as ${STATUS_LABEL[next].toLowerCase()}`);
        });
      }}
    >
      <SelectTrigger aria-label="Enquiry status" className="h-10 w-[150px] text-sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {(Object.keys(STATUS_LABEL) as EnquiryStatus[]).map((s) => (
          <SelectItem key={s} value={s}>
            {STATUS_LABEL[s]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function EnquiryInbox({
  items,
  emptyTitle,
  emptyHint,
  emptyAction,
  basePath,
}: {
  items: InboxItem[];
  emptyTitle: string;
  emptyHint: string;
  emptyAction?: React.ReactNode;
  /** e.g. "/company/enquiries" — each enquiry opens at `${basePath}/${id}` */
  basePath: string;
}) {
  const [tab, setTab] = useState<"all" | "unread" | "received" | "sent" | EnquiryStatus>("all");
  const unreadCount = items.filter((i) => i.unread).length;
  const filtered = useMemo(() => {
    if (tab === "all") return items;
    if (tab === "unread") return items.filter((i) => i.unread);
    if (tab === "received" || tab === "sent") return items.filter((i) => i.direction === tab);
    return items.filter((i) => i.status === tab);
  }, [items, tab]);
  const received = items.filter((i) => i.direction === "received").length;
  const sent = items.length - received;

  if (!items.length) {
    return <EmptyState icon={<Inbox className="h-6 w-6" />} title={emptyTitle} description={emptyHint} action={emptyAction} />;
  }

  return (
    <div>
      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList aria-label="Filter enquiries">
          <TabsTrigger value="all">All · {items.length}</TabsTrigger>
          <TabsTrigger value="unread">Unread · {unreadCount}</TabsTrigger>
          <TabsTrigger value="received">Received · {received}</TabsTrigger>
          <TabsTrigger value="sent">Sent · {sent}</TabsTrigger>
          <TabsTrigger value="new">New</TabsTrigger>
          <TabsTrigger value="closed">Closed</TabsTrigger>
        </TabsList>
      </Tabs>

      {filtered.length === 0 ? (
        <div className="mt-5">
          <EmptyState title="Nothing in this view" description="Try another tab." />
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          {filtered.map((e) => (
            <li
              key={e.id}
              className={cn("rounded-3xl border bg-white p-5 shadow-sm", e.unread ? "border-brand-200 ring-1 ring-brand-100" : "border-stone-200")}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={cn(
                      "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl",
                      e.direction === "received" ? "bg-brand-50 text-brand-700" : "bg-paper text-ink-soft",
                    )}
                    aria-hidden="true"
                  >
                    {e.direction === "received" ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                    {e.unread && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-brand-600" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm text-ink-mute">
                      {e.direction === "received" ? "From " : "To "}
                      {e.counterpart.href ? (
                        <Link href={e.counterpart.href} className="font-semibold text-ink underline-offset-2 hover:underline">
                          {e.counterpart.name}
                        </Link>
                      ) : (
                        <span className="font-semibold text-ink">{e.counterpart.name}</span>
                      )}
                      <span aria-hidden="true"> · </span>
                      <time dateTime={e.lastActivityAt}>{timeAgo(e.lastActivityAt)}</time>
                      {e.unread && <span className="ml-2 rounded-full bg-brand-600 px-2 py-0.5 text-[11px] font-semibold text-white">New activity</span>}
                    </p>
                    <p className="mt-0.5 font-display text-[17px] font-semibold leading-snug tracking-tight text-ink">
                      <Link href={`${basePath}/${e.id}`} className="hover:text-brand-700">
                        {e.about.title}
                      </Link>
                    </p>
                  </div>
                </div>
                {e.direction === "received" ? <StatusControl item={e} /> : <EnquiryStatusBadge status={e.status} />}
              </div>
              <p className="mt-3 line-clamp-2 whitespace-pre-line rounded-2xl bg-paper p-4 text-[15px] leading-relaxed text-ink-soft">{e.message}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="min-w-0 flex-1 truncate text-sm text-ink-mute">
                  {e.lastReply ? (
                    <>
                      <span className="font-semibold text-ink">{e.lastReply.mine ? "You" : e.counterpart.name}:</span> {e.lastReply.body}
                    </>
                  ) : (
                    "No replies yet"
                  )}
                </p>
                <Link
                  href={`${basePath}/${e.id}`}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-white transition-colors hover:bg-ink-soft"
                >
                  <MessageSquare size={15} aria-hidden="true" /> {e.lastReply ? "Open conversation" : "Reply"}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
