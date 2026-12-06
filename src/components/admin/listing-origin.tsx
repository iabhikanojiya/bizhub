"use client";

import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

/**
 * Where a company / contractor listing came from:
 *  - team:    added by the BizHub team, nobody owns it yet
 *  - claimed: added by the team, then taken over by the owner (claim link or approved claim request)
 *  - self:    created by the owner at signup (they created it, so created_by = claimed_by)
 */
export type Origin = "team" | "claimed" | "self";
export type OriginFilter = "all" | Origin;

type Ownable = { claimed_by: string | null; created_by: string | null; claimed_at?: string | null };

export function originOf(row: Ownable): Origin {
  if (!row.claimed_by) return "team";
  return row.created_by === row.claimed_by ? "self" : "claimed";
}

const TABS: { key: OriginFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "team", label: "Listed by team" },
  { key: "claimed", label: "Claimed" },
  { key: "self", label: "Self-registered" },
];

export function OriginBadge({ row }: { row: Ownable }) {
  const origin = originOf(row);
  if (origin === "team") return <Badge variant="unclaimed">Team-listed</Badge>;
  if (origin === "claimed") return <Badge variant="claimed">Claimed by owner</Badge>;
  return <Badge variant="claimed">Self-registered</Badge>;
}

/** One line for the View dialog, e.g. "Added by the team, claimed by the owner on 6 Dec 2026". */
export function originDescription(row: Ownable): string {
  const origin = originOf(row);
  if (origin === "team") return "Added by the team, not claimed yet";
  if (origin === "self") return "Created by the owner at signup";
  const when = row.claimed_at
    ? ` on ${new Date(row.claimed_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`
    : "";
  return `Added by the team, claimed by the owner${when}`;
}

/** Filter tabs with a count per origin. */
export function OriginTabs({ rows, value, onChange }: { rows: Ownable[]; value: OriginFilter; onChange: (v: OriginFilter) => void }) {
  const counts = useMemo(() => {
    const c: Record<OriginFilter, number> = { all: rows.length, team: 0, claimed: 0, self: 0 };
    rows.forEach((r) => c[originOf(r)]++);
    return c;
  }, [rows]);

  return (
    <Tabs value={value} onValueChange={(v) => onChange(v as OriginFilter)} className="mt-4">
      <TabsList className="max-w-full overflow-x-auto">
        {TABS.map((t) => (
          <TabsTrigger key={t.key} value={t.key}>
            {t.label} <span className="ml-1.5 tabular-nums opacity-60">{counts[t.key]}</span>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}

export function matchesOrigin(row: Ownable, filter: OriginFilter): boolean {
  return filter === "all" || originOf(row) === filter;
}
