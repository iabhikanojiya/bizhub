import Image from "next/image";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = "brand",
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string;
  tone?: "brand" | "moss" | "amber" | "ink";
}) {
  const toneClass = {
    brand: "bg-brand-50 text-brand-700",
    moss: "bg-moss-100 text-moss-800",
    amber: "bg-amber-50 text-amber-800",
    ink: "bg-ink text-white",
  }[tone];
  return (
    // Phones: icon on top, then value, then label (an app-style tile, so long labels never squeeze the icon).
    // sm+: label beside the icon, value below.
    <div className="flex min-w-0 flex-col rounded-3xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col-reverse items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="hidden min-w-0 text-sm font-medium text-ink-mute sm:block">{label}</span>
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl", toneClass)} aria-hidden="true">
          <Icon size={19} />
        </span>
      </div>
      <span className="mt-3 block font-display text-[30px] font-semibold leading-none tracking-tight text-ink sm:text-[34px]">{value}</span>
      <span className="mt-1.5 block text-[13px] font-medium leading-snug text-ink-mute sm:hidden">{label}</span>
      {hint && <span className="mt-2 block text-[13px] text-ink-mute">{hint}</span>}
    </div>
  );
}

export function Eyebrow({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.12em]",
        dark ? "border border-white/15 bg-white/10 text-brand-200 backdrop-blur" : "bg-brand-50 text-brand-700",
      )}
    >
      {children}
    </p>
  );
}

/** Header for dashboard pages. */
export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h1 className={cn("font-display text-3xl font-semibold tracking-tight text-ink text-balance sm:text-[40px] sm:leading-[1.08]", eyebrow && "mt-3")}>
          {title}
        </h1>
        {description && <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-soft sm:text-base">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  link,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  link?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
      <div className="max-w-2xl">
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        <h2 className={cn("font-display text-3xl font-semibold tracking-tight text-ink text-balance sm:text-4xl sm:leading-[1.1]", eyebrow && "mt-3")}>
          {title}
        </h2>
        {description && <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-ink-soft sm:text-base">{description}</p>}
      </div>
      {link}
    </div>
  );
}

/**
 * Public page hero: photo behind the floating site header, dark overlay,
 * rounded bottom corners (matches the homepage hero).
 */
export function PublicHero({
  eyebrow,
  title,
  description,
  image,
  children,
  align = "left",
  size = "md",
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  image: { src: string; alt: string };
  children?: React.ReactNode;
  align?: "left" | "center";
  size?: "sm" | "md";
}) {
  return (
    <section className="relative -mt-[64px] overflow-hidden rounded-b-[32px] bg-ink pt-[64px] sm:-mt-[80px] sm:rounded-b-[40px] sm:pt-[80px]">
      <Image src={image.src} alt={image.alt} fill priority sizes="100vw" className="object-cover object-center" />
      <div className="absolute inset-0 bg-ink/65" aria-hidden="true" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-ink/30" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-40 left-1/4 h-80 w-[36rem] rounded-full bg-brand-600/30 blur-3xl" aria-hidden="true" />
      <div
        className={cn(
          "relative mx-auto max-w-7xl px-4 sm:px-6",
          size === "sm" ? "py-12 sm:py-16" : "py-14 sm:py-20",
          align === "center" && "flex flex-col items-center text-center",
        )}
      >
        {eyebrow && <Eyebrow dark>{eyebrow}</Eyebrow>}
        <h1
          className={cn(
            "max-w-3xl font-display font-bold leading-[1.04] tracking-tight text-white text-balance",
            size === "sm" ? "text-4xl sm:text-5xl" : "text-4xl sm:text-6xl",
            eyebrow && "mt-4",
          )}
        >
          {title}
        </h1>
        {description && (
          <p className={cn("mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg", align === "center" && "mx-auto")}>{description}</p>
        )}
        {children && <div className="mt-8 w-full">{children}</div>}
      </div>
    </section>
  );
}
