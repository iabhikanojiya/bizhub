"use client";

import { useMemo, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NoResults } from "@/components/ui/states";
import { ContractorCard, CompanyCard, RequirementCard } from "@/components/cards";
import { CATEGORIES, INDUSTRIES, LOCATIONS } from "@/lib/constants";
import type { Company, Contractor, Requirement } from "@/types";
import { PublicHero } from "@/components/layout/page-parts";

export type BrowseHero = { eyebrow: string; title: string; description: string; image: { src: string; alt: string } };

type Option = { value: string; label: string };
const ALL = "all";
const SERVICE_OPTIONS: Option[] = CATEGORIES.map((c) => ({ value: c.id, label: c.label }));
const CITY_OPTIONS: Option[] = LOCATIONS.map((l) => ({ value: l, label: l }));
const INDUSTRY_OPTIONS: Option[] = INDUSTRIES.map((i) => ({ value: i, label: i }));

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: Option[] }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="h-12 border-transparent bg-paper shadow-none sm:w-[190px]">
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>All {label.toLowerCase()}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Floating search + filter card used inside the public page hero. */
function FilterBar({
  query,
  setQuery,
  placeholder,
  children,
}: {
  query: string;
  setQuery: (v: string) => void;
  placeholder: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-white/20 bg-white p-2 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.45)]" role="search">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-mute" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            className="h-12 w-full rounded-2xl bg-transparent pl-11 pr-10 text-[15px] text-ink placeholder:text-ink-mute focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-ink-mute hover:bg-cream hover:text-ink"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex">{children}</div>
      </div>
    </div>
  );
}

function ResultsHeader({ count, noun, plural, hasActive, onClear }: { count: number; noun: string; plural?: string; hasActive: boolean; onClear: () => void }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <p className="flex items-center gap-2 text-sm text-ink-soft" aria-live="polite">
        <SlidersHorizontal size={16} aria-hidden="true" />
        <span>
          <span className="font-semibold text-ink">{count}</span> {count === 1 ? noun : (plural ?? `${noun}s`)}
          {hasActive ? " match your filters" : ""}
        </span>
      </p>
      {hasActive && (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-stone-200 bg-white px-4 text-sm font-medium text-ink-soft shadow-sm hover:text-ink"
        >
          <X size={14} aria-hidden="true" /> Clear filters
        </button>
      )}
    </div>
  );
}


/** Public pages show filters inside a photo hero; dashboard pages show them inline. */
function Frame({ hero, filters, children }: { hero?: BrowseHero; filters: React.ReactNode; children: React.ReactNode }) {
  if (hero) {
    return (
      <>
        <PublicHero {...hero} size="sm">
          {filters}
        </PublicHero>
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">{children}</section>
      </>
    );
  }
  return (
    <div>
      <div className="mb-8">{filters}</div>
      {children}
    </div>
  );
}

const norm = (s: string) => s.toLowerCase();

/* ---------------- Contractors ---------------- */
export function ContractorBrowse({
  items,
  initial,
  hero,
}: {
  items: Contractor[];
  initial: { query?: string; category?: string; location?: string };
  hero?: BrowseHero;
}) {
  const [query, setQuery] = useState(initial.query ?? "");
  const [service, setService] = useState(initial.category ?? ALL);
  const [city, setCity] = useState(initial.location ?? ALL);
  const [verification, setVerification] = useState(ALL);

  const results = useMemo(() => {
    const q = norm(query.trim());
    return items.filter((c) => {
      if (q && !norm(`${c.businessName} ${c.description} ${c.industriesServed.join(" ")}`).includes(q)) return false;
      if (service !== ALL && !c.services.includes(service)) return false;
      if (city !== ALL && !c.locations.includes(city)) return false;
      if (verification !== ALL && c.verificationStatus !== verification) return false;
      return true;
    });
  }, [items, query, service, city, verification]);
  const hasActive = !!query || service !== ALL || city !== ALL || verification !== ALL;
  const clear = () => {
    setQuery("");
    setService(ALL);
    setCity(ALL);
    setVerification(ALL);
  };

  return (
    <Frame
      hero={hero}
      filters={
        <FilterBar query={query} setQuery={setQuery} placeholder="Search contractors by name or industry">
          <FilterSelect label="Services" value={service} onChange={setService} options={SERVICE_OPTIONS} />
          <FilterSelect label="Cities" value={city} onChange={setCity} options={CITY_OPTIONS} />
          <FilterSelect
            label="Statuses"
            value={verification}
            onChange={setVerification}
            options={[
              { value: "verified", label: "Verified" },
              { value: "pending", label: "Verification pending" },
              { value: "unverified", label: "Unverified" },
            ]}
          />
        </FilterBar>
      }
    >
        <ResultsHeader count={results.length} noun="contractor" hasActive={hasActive} onClear={clear} />
        {results.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((c) => (
              <ContractorCard key={c.id} contractor={c} />
            ))}
          </div>
        ) : (
          <NoResults onClear={clear} />
        )}
    </Frame>
  );
}

/* ---------------- Companies ---------------- */
export function CompanyBrowse({
  items,
  initial,
  hero,
}: {
  items: (Company & { openCount: number })[];
  initial: { query?: string; location?: string };
  hero?: BrowseHero;
}) {
  const [query, setQuery] = useState(initial.query ?? "");
  const [industry, setIndustry] = useState(ALL);
  const [city, setCity] = useState(initial.location ?? ALL);
  const [hiring, setHiring] = useState(ALL);

  const results = useMemo(() => {
    const q = norm(query.trim());
    return items.filter((c) => {
      if (q && !norm(`${c.businessName} ${c.description} ${c.industry}`).includes(q)) return false;
      if (industry !== ALL && c.industry !== industry) return false;
      if (city !== ALL && c.location !== city) return false;
      if (hiring === "hiring" && c.openCount === 0) return false;
      return true;
    });
  }, [items, query, industry, city, hiring]);
  const hasActive = !!query || industry !== ALL || city !== ALL || hiring !== ALL;
  const clear = () => {
    setQuery("");
    setIndustry(ALL);
    setCity(ALL);
    setHiring(ALL);
  };

  return (
    <Frame
      hero={hero}
      filters={
        <FilterBar query={query} setQuery={setQuery} placeholder="Search companies by name or industry">
          <FilterSelect label="Industries" value={industry} onChange={setIndustry} options={INDUSTRY_OPTIONS} />
          <FilterSelect label="Cities" value={city} onChange={setCity} options={CITY_OPTIONS} />
          <FilterSelect label="Companies" value={hiring} onChange={setHiring} options={[{ value: "hiring", label: "Hiring now" }]} />
        </FilterBar>
      }
    >
        <ResultsHeader count={results.length} noun="company" plural="companies" hasActive={hasActive} onClear={clear} />
        {results.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((c) => (
              <CompanyCard key={c.id} company={c} openCount={c.openCount} />
            ))}
          </div>
        ) : (
          <NoResults onClear={clear} />
        )}
    </Frame>
  );
}

/* ---------------- Requirements ---------------- */
export function RequirementBrowse({
  items,
  initial,
  hero,
}: {
  items: (Requirement & { companyName?: string })[];
  initial: { query?: string; category?: string; location?: string };
  hero?: BrowseHero;
}) {
  const [query, setQuery] = useState(initial.query ?? "");
  const [service, setService] = useState(initial.category ?? ALL);
  const [city, setCity] = useState(initial.location ?? ALL);

  const results = useMemo(() => {
    const q = norm(query.trim());
    return items.filter((r) => {
      if (q && !norm(`${r.title} ${r.description} ${r.companyName ?? ""}`).includes(q)) return false;
      if (service !== ALL && r.category !== service) return false;
      if (city !== ALL && r.location !== city) return false;
      return true;
    });
  }, [items, query, service, city]);
  const hasActive = !!query || service !== ALL || city !== ALL;
  const clear = () => {
    setQuery("");
    setService(ALL);
    setCity(ALL);
  };

  return (
    <Frame
      hero={hero}
      filters={
        <FilterBar query={query} setQuery={setQuery} placeholder="Search jobs, companies or skills">
          <FilterSelect label="Services" value={service} onChange={setService} options={SERVICE_OPTIONS} />
          <FilterSelect label="Cities" value={city} onChange={setCity} options={CITY_OPTIONS} />
        </FilterBar>
      }
    >
        <ResultsHeader count={results.length} noun="open requirement" hasActive={hasActive} onClear={clear} />
        {results.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((r) => (
              <RequirementCard key={r.id} requirement={r} companyName={r.companyName} />
            ))}
          </div>
        ) : (
          <NoResults onClear={clear} />
        )}
    </Frame>
  );
}
