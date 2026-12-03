import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BadgeCheck, Building2, Handshake, Users } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/layout/site";
import { PublicHero, SectionHeader } from "@/components/layout/page-parts";

export const metadata = {
  title: "About",
  description: "WorkBridge is a B2B connection platform for industrial businesses and manpower contractors — not a job portal, not an auction site.",
};

const PILLARS = [
  {
    icon: Building2,
    title: "For companies",
    text: "Manufacturing plants, warehouses and operational businesses post manpower and service needs — packing helpers, loaders, housekeeping, security, machine operators — and hear directly from capable contractors.",
  },
  {
    icon: Users,
    title: "For contractors",
    text: "Manpower suppliers and facility-service firms showcase capacity, services and cities, discover live opportunities, and contact hiring companies directly.",
  },
  {
    icon: BadgeCheck,
    title: "Trust first",
    text: "Verified badges, GST and compliance signals, and complete business profiles keep the network credible. Contact details are shared only with members who've completed their own profile.",
  },
  {
    icon: Handshake,
    title: "No bidding chaos",
    text: "Enquiries start a direct business conversation. Rates and terms are discussed between the parties — never auctioned.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main>
        <PublicHero
          eyebrow="About WorkBridge"
          title="A serious marketplace for industrial work"
          description="WorkBridge connects the two sides of outsourced operations: businesses that need reliable contractors, and contractors looking for steady business."
          image={{ src: "/images/cat-manpower.jpg", alt: "Industrial worker on a factory floor" }}
        />

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
          <SectionHeader eyebrow="What we stand for" title="Built for how industrial hiring actually happens" />
          <div className="grid gap-4 md:grid-cols-2">
            {PILLARS.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-[28px] border border-stone-200 bg-white p-7 shadow-sm sm:p-9">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700" aria-hidden="true">
                  <Icon size={22} />
                </span>
                <h2 className="mt-5 font-display text-2xl font-semibold tracking-tight text-ink">{title}</h2>
                <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink-soft">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="px-3 pb-4 sm:px-4">
          <div className="relative mx-auto max-w-[1400px] overflow-hidden rounded-[32px] bg-ink sm:rounded-[40px]">
            <Image src="/images/deal-meeting.jpg" alt="" aria-hidden="true" fill sizes="100vw" className="object-cover opacity-35" />
            <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/80 to-ink/90" aria-hidden="true" />
            <div className="relative mx-auto flex max-w-3xl flex-col items-center px-6 py-14 text-center sm:py-16">
              <h2 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-5xl">See it in action</h2>
              <p className="mt-4 text-white/75">Browse contractors, companies and live requirements from plants and warehouses.</p>
              <div className="mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
                <Link href="/contractors" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-600 px-7 font-semibold text-white hover:bg-brand-500">
                  Find contractors <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <Link href="/requirements" className="inline-flex h-12 items-center justify-center rounded-full border border-white/25 bg-white/10 px-7 font-semibold text-white backdrop-blur hover:bg-white hover:text-ink">
                  Browse opportunities
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
