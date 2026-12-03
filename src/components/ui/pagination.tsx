"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./button";

export function Pagination({
  page,
  totalPages,
  onPage,
  total,
  label = "results",
}: {
  page: number;
  totalPages: number;
  onPage: (p: number) => void;
  total: number;
  label?: string;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-2 pt-6">
      <p className="text-[13px] text-ink-mute">
        Page {page} of {totalPages} · {total} {label}
      </p>
      <div className="flex items-center gap-1.5">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <ChevronLeft size={16} aria-hidden="true" />
        </Button>
        {Array.from({ length: totalPages }).slice(0, 5).map((_, i) => {
          const p = i + 1;
          return (
            <Button key={p} variant={p === page ? "secondary" : "ghost"} size="sm" onClick={() => onPage(p)} aria-label={`Page ${p}`}>
              {p}
            </Button>
          );
        })}
        <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Next page">
          <ChevronRight size={16} aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
