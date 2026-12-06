import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Briefcase, Building2, Inbox, Send, Sparkles } from "lucide-react";
import { StatCard } from "@/components/layout/page-parts";
import { VerificationCard } from "@/components/workspace/verification-card";
import { RequirementCard } from "@/components/cards";
import { EnquiryStatusBadge } from "@/components/badges";
import { EmptyState } from "@/components/ui/states";
import { getMyBusiness } from "@/lib/business";
import { listInbox } from "@/lib/data/workspace";
import { listOpenRequirements } from "@/lib/data/marketplace";
import { timeAgo } from "@/lib/format";

export const metadata = { title: "Contractor dashboard" };

function SectionTitle({ title, href, link }: { title: string; href: string; link: string }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="font-display text-xl font-semibold tracking-tight text-ink">{title}</h2>
      <Link href={href} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
        {link} <ArrowRight size={15} aria-hidden="true" />
      </Link>
    </div>
  );
}

export default async function ContractorDashboard() {
  const me = await getMyBusiness();
  if (me.kind !== "contractor") redirect("/login");
  if (!me.contractor) redirect("/onboarding");
  const c = me.contractor;
  const cities = c.service_cities?.length ? c.service_cities : c.city ? [c.city] : [];

  const [open, inbox] = await Promise.all([
    listOpenRequirements(),
    listInbox({ side: "contractor", entityId: c.id, userId: me.userId }),
  ]);
  const matching = open.filter((r) => (!me.services.length || me.services.includes(r.category)) && (!cities.length || cities.includes(r.location)));
  const sent = inbox.filter((e) => e.direction === "sent").length;
  const received = inbox.filter((e) => e.direction === "received").length;
  const replied = inbox.filter((e) => e.direction === "sent" && e.status !== "new").length;
  const firstName = me.contact?.contact_name?.split(" ")[0];

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[32px] bg-ink p-6 text-white sm:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-600/40 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-32 left-10 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p className="text-sm font-medium text-white/60">
              {c.business_name}
              {cities.length ? ` · ${cities.slice(0, 3).join(", ")}${cities.length > 3 ? "…" : ""}` : ""}
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              {firstName ? `Hello, ${firstName}` : "Welcome to your workspace"}
            </h1>
            <p className="mt-3 leading-relaxed text-white/70">
              {matching.length
                ? `${matching.length} open ${matching.length === 1 ? "requirement matches" : "requirements match"} your services and cities.`
                : "No exact matches right now. Browse all opportunities or introduce yourself to companies."}
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <Link
              href="/contractor/opportunities"
              className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-brand-600 px-6 text-sm font-semibold text-white shadow-[0_8px_24px_-8px_rgba(0,110,250,0.8)] transition-colors hover:bg-brand-500"
            >
              <Briefcase size={18} aria-hidden="true" /> Find opportunities
            </Link>
            <Link
              href="/contractor/companies"
              className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/20 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white hover:text-ink"
            >
              <Building2 size={18} aria-hidden="true" /> Find companies
            </Link>
          </div>
        </div>
      </section>

      <VerificationCard
        status={c.verification_status}
        note={c.verification_note}
        requestedAt={c.verification_requested_at}
        gst={c.gst}
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Matching jobs" value={matching.length} icon={Sparkles} />
        <StatCard label="Enquiries sent" value={sent} icon={Send} tone="ink" />
        <StatCard label="Replied / in progress" value={replied} icon={Inbox} tone="moss" />
        <StatCard label="Companies contacted you" value={received} icon={Building2} tone={received ? "amber" : "brand"} />
      </div>

      <section>
        <SectionTitle title="Jobs that match your profile" href="/contractor/opportunities" link="All opportunities" />
        {matching.length ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {matching.slice(0, 6).map((r) => (
              <RequirementCard key={r.id} requirement={r} companyName={r.companyName} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Briefcase className="h-6 w-6" />}
            title="No matching jobs yet"
            description="Add more services or cities to your profile, or browse every open requirement."
          />
        )}
      </section>

      <section>
        <SectionTitle title="Recent enquiries" href="/contractor/enquiries" link="Open inbox" />
        {inbox.length ? (
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {inbox.slice(0, 4).map((e) => (
              <li key={e.id} className="min-w-0">
                  <Link
                    href={`/contractor/enquiries/${e.id}`}
                    className={`block rounded-3xl border bg-white p-4 shadow-sm transition-all active:scale-[0.98] hover:border-stone-300 ${e.unread ? "border-brand-200 ring-1 ring-brand-100" : "border-stone-200"}`}
                  >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 truncate text-sm font-semibold text-ink">
                        {e.unread && <span className="h-2 w-2 shrink-0 rounded-full bg-brand-600" aria-label="New activity" />}
                      {e.direction === "sent" ? `You → ${e.counterpart.name}` : e.counterpart.name}
                    </p>
                    <p className="truncate text-xs text-ink-mute">
                      {e.about.title} · {timeAgo(e.createdAt)}
                    </p>
                  </div>
                  <EnquiryStatusBadge status={e.status} />
                </div>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-soft">{e.message}</p>
                </Link>
                </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={<Inbox className="h-6 w-6" />} title="No enquiries yet" description="Open a job post and send an enquiry with your capacity and rates." />
        )}
      </section>
    </div>
  );
}
