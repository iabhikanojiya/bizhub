"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const ALL = "all";

export type FilterOption = { value: string; label: string; count: number };

/**
 * Build dropdown options from the rows: every value that appears (plus any
 * `known` values, so the list order stays familiar), each with its row count.
 */
export function optionsFrom<T>(
  rows: T[],
  valuesOf: (row: T) => (string | null | undefined)[],
  opts: { known?: readonly string[]; labelOf?: (v: string) => string } = {},
): FilterOption[] {
  const counts = new Map<string, number>();
  for (const r of rows) {
    for (const v of new Set(valuesOf(r).filter((x): x is string => !!x && !!x.trim()))) {
      counts.set(v, (counts.get(v) ?? 0) + 1);
    }
  }
  const known = (opts.known ?? []).filter((k) => counts.has(k));
  const extra = [...counts.keys()].filter((k) => !known.includes(k)).sort((a, b) => a.localeCompare(b));
  return [...known, ...extra].map((v) => ({ value: v, label: opts.labelOf?.(v) ?? v, count: counts.get(v) ?? 0 }));
}

/** A compact admin filter dropdown; "all" means no filter. */
export function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={`h-11 w-full sm:w-[190px] ${value !== ALL ? "border-brand-600 text-brand-800" : ""}`}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>All {label.toLowerCase()}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label} ({o.count})
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export const VERIFICATION_LABEL: Record<string, string> = { verified: "Verified", pending: "Pending", unverified: "Not verified" };
