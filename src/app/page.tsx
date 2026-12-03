import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  LayoutGrid,
  SlidersHorizontal,
  UserCog,
  Users,
} from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/layout/site";
import { EmptyState } from "@/components/ui/states";
import { Hero } from "@/components/hero";
import { ContractorCard, RequirementCard, CompanyCard } from "@/components/cards";
import { CATEGORIES } from "@/lib/constants";
import { CATEGORY_IMAGES, IMAGES } from "@/lib/images";
import { listCompanies, listContractors, listOpenRequirements } from "@/lib/data/marketplace";
import { getViewer } from "@/lib/viewer";

export const metadata = {
  title: "WorkBridge — Where Businesses & Contractors Connect",
  description:
    "Find trusted manpower and service contractors for your factory or warehouse — or discover companies posting real requirements across India.",
};

const SERVICE_ORDER = [
  "manpower-supply",
  "security",
  "housekeeping",
  "logistics",
  "machine-operation",
  "loading-unloading",
  "electrical",
  "construction",
];

const COMPANY_STEPS = [
  { title: "Search", text: "Find contractors by service, city and worker capacity." },
  { title: "Explore", text: "Review profiles, services, experience and trust signals." },
  { title: "Connect", text: "Send an enquiry directly — no bidding, no middlemen." },
  { title: "Work together", text: "Discuss rates and compliance on a call, then start work." },
];

const CONTRACTOR_STEPS = [
  { title: "Create profile", text: "List your services, capacity and the cities you serve." },
  { title: "Discover opportunities", text: "Browse live requirements matched to your trade." },
  { title: "Connect with companies", text: "Enquire with your capacity, compliance and rates." },
  { title: "Grow your business", text: "Win repeat work from plants and warehouses near you." },
];

const WHY_POINTS = [
  { icon: LayoutGrid, title: "One place to discover contractors", text: "Instead of relying only on referrals and scattered contacts." },
  { icon: SlidersHorizontal, title: "Business-focused discovery", text: "Search by service, location, capacity and industry — not resumes." },
  { icon: ArrowLeftRight, title: "Two-sided network", text: "Companies discover contractors, and contractors discover live opportunities." },
  { icon: UserCog, title: "Managed marketplace", text: "Our team seeds and maintains business profiles and requirements." },
];

function SectionIntro({
  eyebrow,
  title,
  description,
  href,
  linkLabel,
  dark = false,
  id,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  dark?: boolean;
  id: string;
}) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
      <div className="max-w-2xl">
        <p
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] ${
            dark ? "bg-white/10 text-brand-200" : "bg-brand-50 text-brand-700"
          }`}
        >
          {eyebrow}
        </p>
        <h2
          id={id}
          className={`mt-4 font-display text-3xl font-semibold leading-[1.08] tracking-tight text-balance sm:text-[44px] ${
            dark ? "text-white" : "text-ink"
          }`}
        >
          {title}
        </h2>
        {description && (
          <p className={`mt-4 max-w-xl text-base leading-relaxed ${dark ? "text-white/70" : "text-ink-soft"}`}>{description}</p>
        )}
      </div>
      {href && linkLabel && (
        <Link
          href={href}
          className={`group inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-sm font-semibold transition-colors ${
            dark
              ? "border-white/20 text-white hover:bg-white hover:text-ink"
              : "border-stone-300 bg-white text-ink hover:border-ink hover:bg-ink hover:text-white"
          }`}
        >
          {linkLabel}
          <ArrowRight size={16} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

function StepList({ steps }: { steps: { title: string; text: string }[] }) {
  return (
    <ol className="relative mt-8 space-y-7 before:absolute before:bottom-3 before:left-[19px] before:top-3 before:w-px before:bg-stone-200">
      {steps.map((s, i) => (
        <li key={s.title} className="relative flex gap-4">
          <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-white font-display text-sm font-semibold text-brand-700 shadow-sm">
            {String(i + 1).padStart(2, "0")}
          </span>
          <span className="pt-1.5">
            <span className="block font-display text-lg font-semibold tracking-tight text-ink">{s.title}</span>
            <span className="mt-1 block text-[15px] leading-relaxed text-ink-soft">{s.text}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export default async function HomePage() {
  const [contractors, companies, requirements, viewer] = await Promise.all([listContractors(), listCompanies(), listOpenRequirements(), getViewer()]);
  // Signed-in users only see their side of the marketplace
  const side = viewer?.role === "company" ? "company" : viewer?.role === "contractor" ? "contractor" : null;
  // Verified first (listContractors orders by verification), then newest
  const featuredContractors = contractors.slice(0, 3);
  const openReqs = requirements.slice(0, 3);
  const featuredCompanies = [...companies].sort((a, b) => b.openCount - a.openCount).slice(0, 3);
  const services = SERVICE_ORDER.map((id) => ({
    ...CATEGORIES.find((c) => c.id === id)!,
    image: CATEGORY_IMAGES[id],
  }));

  return (
    <div className="min-h-screen bg-paper">
      <div className="bg-paper">
        <SiteHeader />

        <Hero
          lockMode={side === "company" ? "contractors" : side === "contractor" ? "companies" : undefined}
          contractorSuggestions={contractors.map((c) => ({ name: c.businessName, meta: c.locations.join(", ") }))}
          companySuggestions={companies.map((c) => ({ name: c.businessName, meta: [c.location, c.industry].filter(Boolean).join(" · ") }))}
        />
      </div>

      {/* ---------- SERVICES (bento) ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24" aria-labelledby="services-heading">
        <SectionIntro
          id="services-heading"
          eyebrow="Services"
          title="Every service your site runs on"
          description="From production manpower to facility care — browse contractors by the work you need done."
          href="/services"
          linkLabel="All services"
        />
        <div className="grid auto-rows-[180px] grid-cols-2 gap-3 sm:auto-rows-[210px] sm:gap-4 lg:grid-cols-4">
          {services.map((s, i) => (
            <Link
              key={s.id}
              href={`/contractors?category=${s.id}`}
              className={`group relative overflow-hidden rounded-[28px] bg-ink ${i === 0 ? "col-span-2 row-span-2" : ""}`}
            >
              <Image
                src={s.image.src}
                alt={s.image.alt}
                fill
                loading="lazy"
                sizes={i === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" aria-hidden="true" />
              <span
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur-md transition-all duration-300 group-hover:bg-white group-hover:text-ink"
                aria-hidden="true"
              >
                <ArrowUpRight size={18} />
              </span>
              <span className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <span className={`block font-display font-semibold tracking-tight text-white ${i === 0 ? "text-2xl sm:text-4xl" : "text-lg sm:text-xl"}`}>
                  {s.label}
                </span>
                {i === 0 && (
                  <span className="mt-2 block max-w-sm text-sm leading-relaxed text-white/75 sm:text-base">
                    Skilled and semi-skilled workers for production lines, shifts and seasonal peaks.
                  </span>
                )}
              </span>
            </Link>
          ))}
          <Link
            href="/services"
            className="group flex flex-col justify-between rounded-[28px] border border-brand-200 bg-brand-50 p-5 transition-colors hover:bg-brand-100 sm:p-6"
          >
            <span className="flex h-11 w-11 items-center justify-center self-end rounded-full bg-brand-600 text-white transition-transform group-hover:translate-x-1" aria-hidden="true">
              <ArrowRight size={20} />
            </span>
            <span>
              <span className="block font-display text-lg font-semibold tracking-tight text-ink sm:text-xl">
                +{CATEGORIES.length - services.length} more services
              </span>
              <span className="mt-1 block text-sm text-ink-soft">Packing, catering & the full list</span>
            </span>
          </Link>
        </div>
      </section>

      {side !== "contractor" && (<>
      {/* ---------- CONTRACTORS ---------- */}
      <section className="px-3 sm:px-4" aria-labelledby="contractors-heading">
        <div className="mx-auto max-w-[1400px] rounded-[32px] border border-stone-200 bg-white px-4 py-16 sm:rounded-[40px] sm:px-8 sm:py-20 lg:px-12">
          <div className="mx-auto max-w-7xl">
            <SectionIntro
              id="contractors-heading"
              eyebrow="For companies"
              title="Find contractors ready to work"
              description="Manpower suppliers and service firms with real capacity — check their services, cities and trust signals."
              href="/contractors"
              linkLabel="View all contractors"
            />
            {featuredContractors.length ? (
              <div className="grid gap-5 md:grid-cols-3">
                {featuredContractors.map((c) => (
                  <ContractorCard key={c.id} contractor={c} />
                ))}
              </div>
            ) : (
              <EmptyState title="Contractors are joining soon" description="Be among the first — contractors who sign up appear here." />
            )}
          </div>
        </div>
      </section>
      </>)}

      {side !== "company" && (<>
      {/* ---------- OPPORTUNITIES (dark) ---------- */}
      <section className="mt-4 px-3 sm:px-4" aria-labelledby="opps-heading">
        <div className="relative mx-auto max-w-[1400px] overflow-hidden rounded-[32px] bg-ink px-4 py-16 sm:rounded-[40px] sm:px-8 sm:py-20 lg:px-12">
          <div className="pointer-events-none absolute -right-40 -top-40 h-[30rem] w-[30rem] rounded-full bg-brand-600/30 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-48 left-0 h-[26rem] w-[26rem] rounded-full bg-emerald-500/10 blur-3xl" aria-hidden="true" />
          <div className="relative mx-auto max-w-7xl">
            <SectionIntro
              id="opps-heading"
              dark
              eyebrow="For contractors"
              title="Companies looking for contractors"
              description="Live manpower needs from plants and warehouses. Open one, check the scope, and send an enquiry — no bidding."
              href="/requirements"
              linkLabel="All opportunities"
            />
            {openReqs.length ? (
              <div className="grid gap-5 md:grid-cols-3">
                {openReqs.map((r) => (
                  <RequirementCard key={r.id} requirement={r} companyName={r.companyName} />
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-white/20 px-6 py-14 text-center text-white/70">
                No open requirements right now. New posts from companies appear here.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ---------- COMPANIES ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24" aria-labelledby="cos-heading">
        <SectionIntro
          id="cos-heading"
          eyebrow="For contractors"
          title="Connect with businesses that need your services"
          description="WorkBridge runs both ways. These companies hire contractors through the platform."
          href="/companies"
          linkLabel="View all companies"
        />
        {featuredCompanies.length === 0 && (
          <EmptyState title="Companies are joining soon" description="Companies that sign up and post requirements appear here." />
        )}
        <div className="grid gap-5 md:grid-cols-3">
          {featuredCompanies.map((c) => (
            <CompanyCard
              key={c.id}
              company={c}
              openCount={c.openCount}
            />
          ))}
        </div>
      </section>
      </>)}

      {/* ---------- HOW IT WORKS ---------- */}
      <section className="px-3 sm:px-4" aria-labelledby="hiw-heading">
        <div className="mx-auto max-w-[1400px] rounded-[32px] border border-stone-200 bg-white px-4 py-16 sm:rounded-[40px] sm:px-8 sm:py-20 lg:px-12">
          <div className="mx-auto max-w-7xl">
            <SectionIntro
              id="hiw-heading"
              eyebrow="How it works"
              title="Search, review, connect"
              description="Four simple steps on either side of the marketplace."
              href="/how-it-works"
              linkLabel="Learn more"
            />
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-[28px] border border-stone-200 bg-paper p-6 sm:p-10">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white" aria-hidden="true">
                    <Building2 size={22} />
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-semibold tracking-tight text-ink">I need contractors</h3>
                    <p className="text-sm text-ink-mute">For plants, warehouses & sites</p>
                  </div>
                </div>
                <StepList steps={COMPANY_STEPS} />
                <Link
                  href="/contractors"
                  className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
                >
                  Find contractors <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
              <div className="rounded-[28px] border border-stone-200 bg-paper p-6 sm:p-10">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-white" aria-hidden="true">
                    <Users size={22} />
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-semibold tracking-tight text-ink">I am a contractor</h3>
                    <p className="text-sm text-ink-mute">For manpower & service firms</p>
                  </div>
                </div>
                <StepList steps={CONTRACTOR_STEPS} />
                <Link
                  href="/requirements"
                  className="mt-8 inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-6 text-sm font-semibold text-white transition-colors hover:bg-ink-soft"
                >
                  Find opportunities <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- WHY (bento) ---------- */}
      <section id="why" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24" aria-labelledby="why-heading">
        <SectionIntro id="why-heading" eyebrow="Why WorkBridge" title="Built for how industrial hiring actually happens" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <figure className="relative min-h-[320px] overflow-hidden rounded-[28px] bg-ink md:col-span-2 lg:col-span-1 lg:row-span-2">
            <Image
              src="/images/pro-engineer.jpg"
              alt="Engineer reviewing production data on a plant floor"
              fill
              loading="lazy"
              sizes="(min-width: 1024px) 33vw, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" aria-hidden="true" />
            <figcaption className="absolute inset-x-0 bottom-0 p-6 text-sm leading-relaxed text-white/85">
              Engineers and supervisors coordinate daily deployment with contractors.
            </figcaption>
          </figure>
          {WHY_POINTS.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="group rounded-[28px] border border-stone-200 bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_40px_-16px_rgba(22,25,29,0.18)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-600 group-hover:text-white" aria-hidden="true">
                <Icon size={22} />
              </span>
              <h3 className="mt-5 font-display text-lg font-semibold tracking-tight text-ink">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{text}</p>
            </div>
          ))}
          <div className="flex flex-col justify-between gap-6 rounded-[28px] bg-moss-800 p-7 text-white sm:flex-row sm:items-center md:col-span-2 lg:col-span-3">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15" aria-hidden="true">
                <BadgeCheck size={24} />
              </span>
              <div>
                <h3 className="font-display text-lg font-semibold tracking-tight">Trust signals on every profile</h3>
                <p className="mt-1 max-w-2xl text-[15px] leading-relaxed text-white/80">
                  Verified status and team-listed labels give you useful context before you pick up the phone.
                </p>
              </div>
            </div>
            <Link
              href="/how-it-works"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-full bg-white px-5 text-sm font-semibold text-moss-800 transition-colors hover:bg-moss-100 sm:self-auto"
            >
              Learn more <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="px-3 pb-4 sm:px-4" aria-labelledby="cta">
        <div className="relative mx-auto max-w-[1400px] overflow-hidden rounded-[32px] bg-ink sm:rounded-[40px]">
          <Image
            src={IMAGES.cta.src}
            alt=""
            aria-hidden="true"
            fill
            loading="lazy"
            sizes="100vw"
            className="object-cover object-[center_30%] opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/80 to-ink/90" aria-hidden="true" />
          <div className="relative mx-auto flex max-w-7xl flex-col items-center px-6 py-12 text-center sm:px-12 sm:py-16">
            <h2 id="cta" className="max-w-2xl font-display text-3xl font-semibold leading-[1.08] tracking-tight text-white text-balance sm:text-5xl">
              Looking for the right business connection?
            </h2>
            <p className="mt-4 max-w-xl text-base sm:text-lg leading-relaxed text-white/75">
              Whether you need a contractor for your plant — or you&apos;re a contractor looking for your next opportunity — start with WorkBridge.
            </p>
            <div className="mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
              {side !== "contractor" && (<>
              <Link
                href="/contractors"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-600 px-8 text-base font-semibold text-white shadow-[0_10px_30px_-8px_rgba(0,110,250,0.7)] transition-all hover:bg-brand-500 active:scale-[0.98]"
              >
                Find contractors <ArrowRight size={18} aria-hidden="true" />
              </Link>
              </>)}
              {side !== "company" && (<>
              <Link
                href="/requirements"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-8 text-base font-semibold text-white backdrop-blur-md transition-colors hover:bg-white hover:text-ink"
              >
                Find opportunities
              </Link>
              </>)}
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
