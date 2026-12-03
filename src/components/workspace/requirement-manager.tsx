"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { CalendarDays, Eye, FileText, Inbox, MapPin, MoreHorizontal, PlusCircle, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { RequirementStatusBadge } from "@/components/badges";
import { EmptyState } from "@/components/ui/states";
import { CATEGORY_MAP } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { deleteRequirement, setRequirementStatus } from "@/lib/actions/workspace";
import type { MyRequirement } from "@/lib/data/workspace";

function Actions({ r }: { r: MyRequirement }) {
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; message?: string }>, done: string) =>
    start(async () => {
      const res = await fn();
      if (res.ok) toast.success(done);
      else toast.error(res.message ?? "Something went wrong");
    });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" aria-label={`Actions for ${r.title}`} disabled={pending}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {r.status === "published" && (
          <DropdownMenuItem asChild>
            <Link href={`/requirements/${r.id}`}>View public post</Link>
          </DropdownMenuItem>
        )}
        {r.status !== "published" && (
          <DropdownMenuItem onSelect={() => run(() => setRequirementStatus(r.id, "published"), "Requirement published")}>Publish</DropdownMenuItem>
        )}
        {r.status === "published" && (
          <DropdownMenuItem onSelect={() => run(() => setRequirementStatus(r.id, "closed"), "Requirement closed")}>Close (stop enquiries)</DropdownMenuItem>
        )}
        {r.status === "draft" && (
          <DropdownMenuItem className="text-red-700" onSelect={() => run(() => deleteRequirement(r.id), "Draft deleted")}>
            Delete draft
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function RequirementManager({ items }: { items: MyRequirement[] }) {
  const [tab, setTab] = useState<"all" | "published" | "draft" | "closed">("all");
  const list = useMemo(() => (tab === "all" ? items : items.filter((r) => r.status === tab)), [items, tab]);
  const count = (s: string) => items.filter((r) => r.status === s).length;

  if (!items.length) {
    return (
      <EmptyState
        icon={<FileText className="h-6 w-6" />}
        title="No requirements yet"
        description="Post your first requirement — contractors in your city will see it and contact your HR."
        action={
          <Button variant="accent" asChild>
            <Link href="/company/requirements/new">
              <PlusCircle /> Post requirement
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div>
      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList aria-label="Filter requirements">
          <TabsTrigger value="all">All · {items.length}</TabsTrigger>
          <TabsTrigger value="published">Live · {count("published")}</TabsTrigger>
          <TabsTrigger value="draft">Drafts · {count("draft")}</TabsTrigger>
          <TabsTrigger value="closed">Closed · {count("closed")}</TabsTrigger>
        </TabsList>
      </Tabs>
      {list.length === 0 ? (
        <div className="mt-5">
          <EmptyState title="Nothing in this view" description="Try another tab." />
        </div>
      ) : (
        <ul className="mt-5 grid gap-3 lg:grid-cols-2">
          {list.map((r) => (
            <li key={r.id} className="flex flex-col rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <RequirementStatusBadge status={r.status} />
                    <span className="text-xs font-semibold text-brand-700">{CATEGORY_MAP[r.category] ?? "Service"}</span>
                  </div>
                  <p className="mt-2 font-display text-lg font-semibold leading-snug tracking-tight text-ink">{r.title}</p>
                </div>
                <Actions r={r} />
              </div>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-ink-soft">
                <span className="inline-flex items-center gap-1.5">
                  <Users size={15} aria-hidden="true" /> {r.workers} workers
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={15} aria-hidden="true" /> {r.location || "—"}
                </span>
                {r.startDate && (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays size={15} aria-hidden="true" /> Starts {formatDate(r.startDate)}
                  </span>
                )}
              </div>
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-stone-100 pt-4">
                <Link
                  href="/company/enquiries"
                  className="inline-flex min-h-10 items-center gap-2 rounded-full bg-paper px-4 text-sm font-semibold text-ink transition-colors hover:bg-brand-50"
                >
                  <Inbox size={16} aria-hidden="true" /> {r.enquiryCount} {r.enquiryCount === 1 ? "enquiry" : "enquiries"}
                </Link>
                {r.status === "published" && (
                  <Link href={`/requirements/${r.id}`} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
                    <Eye size={16} aria-hidden="true" /> View post
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
