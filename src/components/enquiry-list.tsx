"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EnquiryStatusBadge } from "@/components/badges";
import { EmptyState } from "@/components/ui/states";
import { timeAgo } from "@/lib/format";
import { Inbox } from "lucide-react";
import type { Enquiry } from "@/types";

export function EnquiryList({ enquiries, emptyHint }: { enquiries: Enquiry[]; emptyHint: string }) {
  const [tab, setTab] = useState("all");
  const filtered = useMemo(
    () => (tab === "all" ? enquiries : enquiries.filter((e) => e.status === tab)),
    [tab, enquiries],
  );

  return (
    <div>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="all">All ({enquiries.length})</TabsTrigger>
          <TabsTrigger value="new">New</TabsTrigger>
          <TabsTrigger value="contacted">Contacted</TabsTrigger>
          <TabsTrigger value="in_progress">In progress</TabsTrigger>
          <TabsTrigger value="closed">Closed</TabsTrigger>
        </TabsList>
      </Tabs>
      {filtered.length === 0 ? (
        <div className="mt-4">
          <EmptyState icon={<Inbox className="h-6 w-6" />} title="No enquiries here" description={emptyHint} />
        </div>
      ) : (
        <>
          {/* Mobile: cards */}
          <div className="mt-4 space-y-2 md:hidden">
            {filtered.map((e) => (
              <Card key={e.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/admin/enquiries/${e.id}`} className="text-sm font-semibold hover:text-brand-700">{e.subjectTitle}</Link>
                    <EnquiryStatusBadge status={e.status} />
                  </div>
                  <p className="mt-1 text-xs text-ink-mute">{e.fromName} → {e.toName} · {timeAgo(e.createdAt)}</p>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-soft">{e.message}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          {/* Desktop: table */}
          <div className="mt-4 hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Subject</TableHead>
                  <TableHead>From → To</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Received</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium"><Link href={`/admin/enquiries/${e.id}`} className="hover:text-brand-700 hover:underline">{e.subjectTitle}</Link></TableCell>
                    <TableCell className="text-xs text-ink-mute">{e.fromName} → {e.toName}</TableCell>
                    <TableCell className="max-w-xs truncate text-ink-soft">{e.message}</TableCell>
                    <TableCell><EnquiryStatusBadge status={e.status} /></TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-ink-mute">{timeAgo(e.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
