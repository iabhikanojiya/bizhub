import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Logo } from "./logo";

const FOOTER_COLS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "How It Works", href: "/how-it-works" },
      { label: "Services", href: "/services" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Discover",
    links: [
      { label: "Contractors", href: "/contractors" },
      { label: "Companies", href: "/companies" },
      { label: "Opportunities", href: "/requirements" },
    ],
  },
  {
    title: "For Businesses",
    links: [
      { label: "Find Contractors", href: "/contractors" },
      { label: "Post a Requirement", href: "/company/requirements/new" },
      { label: "Company Login", href: "/login" },
    ],
  },
  {
    title: "For Contractors",
    links: [
      { label: "Find Companies", href: "/companies" },
      { label: "Find Opportunities", href: "/requirements" },
      { label: "Contractor Login", href: "/login" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="px-3 pb-3 sm:px-4 sm:pb-4">
      <div className="relative mx-auto max-w-[1400px] overflow-hidden rounded-[32px] bg-ink text-white sm:rounded-[40px]">
        {/* Glows */}
        <div className="pointer-events-none absolute -right-32 -top-40 h-[28rem] w-[28rem] rounded-full bg-brand-600/25 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-40 -left-24 h-[24rem] w-[24rem] rounded-full bg-emerald-500/10 blur-3xl" aria-hidden="true" />

        <div className="relative mx-auto max-w-7xl px-6 pt-14 sm:px-10 sm:pt-16 lg:px-12">
          {/* Top: brand + CTA pills */}
          <div className="flex flex-col gap-8 border-b border-white/10 pb-12 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-md">
              <Logo light compact />
              <p className="mt-5 font-display text-2xl font-semibold leading-snug tracking-tight text-white text-balance sm:text-3xl">
                Where businesses & contractors connect.
              </p>
              <p className="mt-3 text-[15px] leading-relaxed text-white/60">
                Built for India&apos;s manufacturing plants, warehouses and industrial operations.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/contractors"
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-500"
              >
                Find contractors
                <ArrowUpRight size={16} aria-hidden="true" className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/requirements"
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white hover:text-ink"
              >
                Find opportunities
                <ArrowUpRight size={16} aria-hidden="true" className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>

          {/* Link columns */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 md:grid-cols-4">
            {FOOTER_COLS.map((c) => (
              <nav key={c.title} aria-label={c.title}>
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-white/45">{c.title}</h3>
                <ul className="mt-4 space-y-1">
                  {c.links.map((l) => (
                    <li key={l.label}>
                      <Link
                        href={l.href}
                        className="group inline-flex min-h-9 items-center gap-1 text-[15px] text-white/75 transition-colors hover:text-white"
                      >
                        {l.label}
                        <ArrowUpRight
                          size={14}
                          aria-hidden="true"
                          className="opacity-0 transition-all duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        {/* Oversized wordmark */}
        <p
          className="pointer-events-none relative select-none text-center font-display text-[15.5vw] font-bold leading-[0.8] tracking-[-0.06em] text-transparent [background-clip:text] [-webkit-background-clip:text] bg-gradient-to-b from-white/15 to-white/0 lg:text-[min(16vw,230px)]"
          aria-hidden="true"
        >
          WorkBridge
        </p>

        {/* Bottom bar */}
        <div className="relative border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-6 py-6 text-[13px] text-white/50 sm:flex-row sm:items-center sm:justify-between sm:px-10 lg:px-12">
            <p>© {new Date().getFullYear()} WorkBridge. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <Link href="/privacy" className="py-2 transition-colors hover:text-white">Privacy Policy</Link>
              <Link href="/terms" className="py-2 transition-colors hover:text-white">Terms</Link>
              <Link href="/contact" className="py-2 transition-colors hover:text-white">Contact</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
