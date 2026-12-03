"use client";

import { Search, X } from "lucide-react";
import { Input } from "./input";

export function SearchBar({
  value,
  onChange,
  placeholder = "Search…",
  onClear,
  size = "default",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  onClear?: () => void;
  size?: "default" | "large";
}) {
  return (
    <div className="relative w-full">
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
        size={size === "large" ? 20 : 16}
        aria-hidden="true"
      />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={size === "large" ? "h-14 border-stone-300 pl-11 pr-10 text-base shadow-none" : "pl-10 pr-9"}
        aria-label="Search"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange("");
            onClear?.();
          }}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-stone-400 hover:bg-paper hover:text-ink"
          aria-label="Clear search"
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function ClearFiltersButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand-700 hover:text-brand-800 hover:underline"
    >
      <X size={14} aria-hidden="true" /> Clear filters
    </button>
  );
}
