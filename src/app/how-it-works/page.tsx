import Link from "next/link";
import { ArrowRight, Building2, Lock, ShieldCheck, Users } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/layout/site";
import { PublicHero, SectionHeader } from "@/components/layout/page-parts";

export const metadata = {
  title: "How It Works",
  description: "Sign in, complete your business profile, then post requirements or contact companies and contractors directly.",
};

const COMPANY = [
  { title: "Sign in with Google", text: "Choose Company and add your company name and city." },
  { title: "Complete your profile", text: "Industry plus your HR / contact person's name, phone and email." },
  { title: "Post a requirement", text: "Workers needed, service, city, duration and start date. HR contact is pre-filled." },
  { title: "Hear from contractors", text: "Contractors call your HR or send an enquiry. Track every enquiry in your inbox." },
];

const CONTRACTOR = [
  { title: "Sign in with Google", text: "Choose Contractor and add your business name and base city." },
  { title: "Complete your profile", text: "Services, cities you serve, worker capacity and a contact person." },
  { title: "Find opportunities", text: "Browse live requirements that match your trade and cities." },
  { title: "Contact the company", text: "See the HR contact on the post, call directly or send an enquiry with your rates." },
];

function StepCard({ icon: Icon, title, subtitle, steps, tone }: { icon: typeof Building2; title: string; subtitle: string; steps: typeof COMPANY; tone: "brand" | "ink" }) {
  return (
    <div className="rounded-[28px] border border-stone-200 bg-white p-6 shadow-sm sm:p-10">
      <div className="flex items-center gap-3">
        <span className={`flex h-12 w-12 items-center justify-center rounded-2xl text-white ${tone === "brand" ? "bg-brand-600" : "bg-ink"}`} aria-hidden="true">
          <Icon size={22} />
        </span>
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">{title}</h2>
          <p className="text-sm text-ink-mute">{subtitle}</p>
        </div>
      </div>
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
    </div>
  );
}

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main>
        <PublicHero
          eyebrow="How it works"
          title="Search. Review. Connect."
          description="Simple discovery, then a direct business conversation. No bidding, no middlemen, no commission."
          image={{ src: "/images/pro-engineer.jpg", alt: "Engineer reviewing production data on a plant floor" }}
        />

        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24">
          <SectionHeader eyebrow="Four steps" title="Pick your side of the marketplace" />
          <div className="grid gap-4 lg:grid-cols-2">
            <StepCard icon={Building2} title="I need contractors" subtitle="For plants, warehouses & sites" steps={COMPANY} tone="brand" />
            <StepCard icon={Users} title="I am a contractor" subtitle="For manpower & service firms" steps={CONTRACTOR} tone="ink" />
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="flex gap-4 rounded-[28px] border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-800" aria-hidden="true">
                <Lock size={22} />
              </span>
              <div>
                <h3 className="font-display text-lg font-semibold tracking-tight text-ink">Private contact details</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">
                  Phone numbers and emails are visible only to signed-in members who have completed their own business profile — never to anonymous visitors.
                </p>
              </div>
            </div>
            <div className="flex gap-4 rounded-[28px] border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-moss-100 text-moss-800" aria-hidden="true">
                <ShieldCheck size={22} />
              </span>
              <div>
                <h3 className="font-display text-lg font-semibold tracking-tight text-ink">Verified badges</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">
                  Our team reviews businesses and marks them Verified, so you have useful context before you pick up the phone.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="px-3 pb-4 sm:px-4">
          <div className="relative mx-auto max-w-[1400px] overflow-hidden rounded-[32px] bg-ink sm:rounded-[40px]">
            <div className="pointer-events-none absolute -bottom-40 left-1/2 h-80 w-[40rem] -translate-x-1/2 rounded-full bg-brand-600/40 blur-3xl" aria-hidden="true" />
            <div className="relative mx-auto flex max-w-3xl flex-col items-center px-6 py-14 text-center sm:py-16">
              <h2 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-5xl">Ready to get started?</h2>
              <p className="mt-4 text-white/75">Sign in with Google, choose Company or Contractor, and set up your workspace in about two minutes.</p>
              <Link href="/login" className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-600 px-7 font-semibold text-white hover:bg-brand-500">
                Get started <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
