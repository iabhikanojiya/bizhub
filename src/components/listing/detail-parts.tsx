import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Eyebrow } from "@/components/layout/page-parts";

/** Rounded hero for profile / job-post pages: photo panel + title block. */
export function DetailHero({
  back,
  image,
  eyebrow,
  title,
  meta,
  badges,
  stats,
}: {
  back: { href: string; label: string };
  /** `unoptimized` for user-uploaded images (already resized on upload, served from storage). */
  image: { src: string; alt: string; unoptimized?: boolean };
  eyebrow: string;
  title: string;
  meta?: React.ReactNode;
  badges?: React.ReactNode;
  stats?: { label: string; value: React.ReactNode; hint?: string }[];
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10">
      <Link
        href={back.href}
        className="inline-flex min-h-10 items-center gap-2 rounded-full border border-stone-200 bg-white px-4 text-sm font-medium text-ink-soft shadow-sm transition-colors hover:text-ink"
      >
        <ArrowLeft size={16} aria-hidden="true" /> {back.label}
      </Link>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-stretch">
        <div className="relative min-h-[240px] overflow-hidden rounded-[32px] bg-ink sm:min-h-[320px]">
          <Image src={image.src} alt={image.alt} fill priority sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" unoptimized={image.unoptimized} />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/40 to-transparent" aria-hidden="true" />
        </div>
        <div className="flex flex-col justify-center rounded-[32px] border border-stone-200 bg-white p-6 shadow-sm sm:p-10">
          <div>
            <Eyebrow>{eyebrow}</Eyebrow>
          </div>
          <h1 className="mt-4 font-display text-3xl font-semibold leading-[1.08] tracking-tight text-ink text-balance sm:text-[44px]">{title}</h1>
          {meta && <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[15px] text-ink-soft">{meta}</div>}
          {badges && <div className="mt-4 flex flex-wrap gap-2">{badges}</div>}
          {stats && stats.length > 0 && (
            <dl className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {stats.map((s) => (
                <div key={s.label} className="rounded-2xl bg-paper p-4">
                  <dt className="text-[13px] font-medium text-ink-mute">{s.label}</dt>
                  <dd className="mt-1 font-display text-2xl font-semibold tracking-tight text-ink">{s.value}</dd>
                  {s.hint && <dd className="text-xs text-ink-mute">{s.hint}</dd>}
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}

export function ContentCard({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-[28px] border border-stone-200 bg-white p-6 shadow-sm sm:p-8 ${className}`}>
      <h2 className="font-display text-xl font-semibold tracking-tight text-ink sm:text-2xl">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function FactList({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="divide-y divide-stone-100">
      {items.map((i) => (
        <div key={i.label} className="flex items-start justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0">
          <dt className="text-ink-mute">{i.label}</dt>
          <dd className="text-right font-medium text-ink">{i.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ChipList({ items, hrefFor }: { items: string[]; hrefFor?: (item: string) => string }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((it) => (
        <li key={it}>
          {hrefFor ? (
            <Link
              href={hrefFor(it)}
              className="inline-flex min-h-10 items-center rounded-full border border-stone-200 bg-paper px-4 text-sm font-medium text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
            >
              {it}
            </Link>
          ) : (
            <span className="inline-flex min-h-10 items-center rounded-full border border-stone-200 bg-paper px-4 text-sm font-medium text-ink">{it}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
