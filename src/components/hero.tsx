"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowRight, Building2, Users, Search, MapPin, X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LOCATIONS } from "@/lib/constants";
import { IMAGES } from "@/lib/images";
import { cn } from "@/lib/utils";

type Mode = "contractors" | "companies";

const COPY: Record<Mode, { placeholder: string; popular: string[] }> = {
  contractors: {
    placeholder: "Search contractors, services or categories",
    popular: ["Manpower", "Security", "Housekeeping", "Transport", "Maintenance", "Facility Management"],
  },
  companies: {
    placeholder: "Search companies or business requirements",
    popular: ["Manufacturing", "Warehouses", "Textiles", "Engineering", "Food Processing", "Logistics"],
  },
};

type Suggestion = { name: string; meta: string };

export function Hero({
  contractorSuggestions = [],
  companySuggestions = [],
  lockMode,
}: {
  contractorSuggestions?: Suggestion[];
  companySuggestions?: Suggestion[];
  /** Signed-in users only search their side of the marketplace. */
  lockMode?: Mode;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(lockMode ?? "contractors");
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [focused, setFocused] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const copy = COPY[mode];

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const pool =
      mode === "contractors"
        ? contractorSuggestions
        : companySuggestions;
    return pool.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 5);
  }, [query, mode, contractorSuggestions, companySuggestions]);

  function submit(e?: React.FormEvent, preset?: string) {
    e?.preventDefault();
    const q = preset ?? query.trim();
    const params = new URLSearchParams();
    if (q) params.set("query", q);
    if (location) params.set("location", location);
    router.push(`${mode === "contractors" ? "/contractors" : "/companies"}${params.toString() ? `?${params}` : ""}`);
  }

  return (
    <section className="relative -mt-[64px] overflow-hidden rounded-b-[32px] pt-[64px] sm:-mt-[80px] sm:rounded-b-[40px] sm:pt-[80px]" aria-labelledby="hero-heading">
      <div className="absolute inset-0">
        <Image
          src={IMAGES.hero.src}
          alt={IMAGES.hero.alt}
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_30%]"
        />
        <div className="absolute inset-0 bg-black/60" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/20 to-black/10" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto flex max-w-[760px] flex-col items-center py-[58px] text-center sm:py-[74px] lg:py-[82px]">
            {/* Trust badge */}
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-white backdrop-blur-sm">
              <Sparkles size={14} aria-hidden="true" className="text-white" />
              Built for Indian Businesses
            </div>

            {/* Headline — exactly 2 lines */}
            <h1
              id="hero-heading"
              className="mt-5 text-center font-display text-[32px] font-bold leading-[0.95] tracking-tight text-white min-[375px]:text-[36px] sm:text-[48px] lg:text-[60px] xl:text-[68px]"
            >
              <span className="block whitespace-nowrap">Where Businesses &</span>
              <span className="block whitespace-nowrap text-white">Contractors Connect</span>
            </h1>

            <p className="mt-6 max-w-[560px] text-center text-[14px] leading-relaxed text-white/85 sm:text-[16px]">
              Find trusted contractors for your business or discover companies looking for your services.
            </p>

            {/* Find mode tabs — compact */}
            {!lockMode && (
            <div className="mt-6 flex w-fit gap-1 rounded-[14px] bg-white/85 p-1 shadow-[0_8px_32px_rgba(0,0,0,0.12)] backdrop-blur-md" role="tablist" aria-label="Find mode">
              {(
                [
                  { key: "contractors" as const, label: "Find Contractors", icon: Building2 },
                  { key: "companies" as const, label: "Find Companies", icon: Users },
                ] as const
              ).map((t) => {
                const active = mode === t.key;
                return (
                  <button
                    key={t.key}
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setMode(t.key);
                      setQuery("");
                    }}
                    className={cn(
                      "flex h-11 min-w-[160px] items-center justify-center gap-2 rounded-[10px] px-5 text-[14px] font-semibold transition-all sm:min-w-[172px]",
                      active
                        ? "bg-black text-white shadow-sm"
                        : "bg-transparent text-ink-soft opacity-80 hover:text-ink hover:opacity-100",
                    )}
                  >
                    <t.icon size={16} aria-hidden="true" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            )}

            {/* Search */}
            <form onSubmit={(e) => submit(e)} className="mt-3 w-full max-w-[640px]" role="search" aria-label="Marketplace search">
              <div
                ref={boxRef}
                className="relative flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-[0_12px_40px_rgba(0,0,0,0.16)] sm:flex-row sm:items-center"
              >
                <div className="relative flex flex-1 items-center">
                  <Search
                    size={18}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-4 text-stone-400"
                  />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setTimeout(() => setFocused(false), 140)}
                    placeholder={copy.placeholder}
                    aria-label={copy.placeholder}
                    autoComplete="off"
                    className="h-[56px] w-full bg-transparent pl-11 pr-10 text-[15px] text-ink placeholder:text-stone-400 focus:outline-none sm:h-[60px]"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery("")}
                      aria-label="Clear search"
                      className="absolute right-3 rounded-full p-1.5 text-stone-400 hover:bg-cream hover:text-ink"
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="relative flex items-center border-t border-stone-200 sm:w-[200px] sm:border-l sm:border-t-0">
                  <MapPin size={16} aria-hidden="true" className="pointer-events-none absolute left-4 text-stone-400" />
                  <select
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    aria-label="Location"
                    className="h-[52px] w-full cursor-pointer appearance-none bg-transparent pl-10 pr-9 text-[14px] font-medium text-ink focus:outline-none sm:h-[60px]"
                  >
                    <option value="">Select location</option>
                    {LOCATIONS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-2 sm:p-1.5 sm:pr-1.5">
                  <Button
                    type="submit"
                    variant="accent"
                    className="h-[48px] w-full rounded-xl px-7 text-[15px] font-semibold sm:h-[48px] sm:w-auto"
                  >
                    Search <ArrowRight size={16} aria-hidden="true" />
                  </Button>
                </div>

                {focused && suggestions.length > 0 && (
                  <ul
                    className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-stone-200 bg-white py-1 shadow-[0_18px_40px_rgba(22,25,29,0.14)]"
                    role="listbox"
                    aria-label="Suggestions"
                  >
                    {suggestions.map((s) => (
                      <li key={s.name}>
                        <button
                          type="button"
                          role="option"
                          aria-selected="false"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => submit(undefined, s.name)}
                          className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-cream"
                        >
                          <span className="truncate text-sm font-medium text-ink">{s.name}</span>
                          <span className="shrink-0 text-xs text-ink-mute">{s.meta}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </form>

            {/* Popular searches — single line only, no left/right clipping */}
            <div className="mt-4 w-full max-w-full overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <div className="mx-auto flex w-max items-center gap-2 whitespace-nowrap px-2 py-1">
                <span className="mr-1 shrink-0 text-xs font-semibold text-white/70">Popular searches:</span>
                {copy.popular.slice(0, 6).map((p) => (
                  <button
                    key={p}
                    onClick={() => submit(undefined, p)}
                    className="shrink-0 whitespace-nowrap rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:border-white hover:bg-white hover:text-ink"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
        </div>
      </div>
    </section>
  );
}
