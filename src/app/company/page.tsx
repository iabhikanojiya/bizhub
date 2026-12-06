import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, FileText, Inbox, PlusCircle, Search, Sparkles, Users } from "lucide-react";
import { StatCard } from "@/components/layout/page-parts";
import { VerificationCard } from "@/components/workspace/verification-card";
import { ContractorCard } from "@/components/cards";
import { EnquiryStatusBadge } from "@/components/badges";
import { EmptyState } from "@/components/ui/states";
import { getMyBusiness } from "@/lib/business";
import { listInbox, listMyRequirements } from "@/lib/data/workspace";
import { listContractors } from "@/lib/data/marketplace";
import { timeAgo } from "@/lib/format";

export const metadata = { title: "Company dashboard" };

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

export default async function CompanyDashboard() {
  const me = await getMyBusiness();
  if (me.kind !== "company") redirect("/login");
  if (!me.company) redirect("/onboarding");
  const company = me.company;

  const [reqs, inbox, contractors] = await Promise.all([
    listMyRequirements(company.id),
    listInbox({ side: "company", entityId: company.id, userId: me.userId }),
    listContractors(),
  ]);
  const live = reqs.filter((r) => r.status === "published");
  const newCount = inbox.filter((e) => e.direction === "received" && e.status === "new").length;
  const contacted = new Set(inbox.map((e) => e.counterpart.name)).size;
  const recommended = contractors.filter((c) => !company.city || c.locations.includes(company.city)).slice(0, 3);
  const firstName = me.contact?.contact_name?.split(" ")[0];

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <section className="relative overflow-hidden rounded-[32px] bg-ink p-6 text-white sm:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-600/40 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-32 left-10 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p className="text-sm font-medium text-white/60">{company.name}{company.city ? ` · ${company.city}` : ""}</p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              {firstName ? `Welcome back, ${firstName}` : "Welcome to your workspace"}
            </h1>
            <p className="mt-3 leading-relaxed text-white/70">
              {live.length
                ? `You have ${live.length} live ${live.length === 1 ? "requirement" : "requirements"}${newCount ? ` and ${newCount} new ${newCount === 1 ? "enquiry" : "enquiries"}` : ""}.`
                : "Post a requirement and contractors in your city can contact your HR directly."}
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <Link
              href="/company/requirements/new"
              className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-brand-600 px-6 text-sm font-semibold text-white shadow-[0_8px_24px_-8px_rgba(0,110,250,0.8)] transition-colors hover:bg-brand-500"
            >
              <PlusCircle size={18} aria-hidden="true" /> Post requirement
            </Link>
            <Link
              href="/company/contractors"
              className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/20 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white hover:text-ink"
            >
              <Search size={18} aria-hidden="true" /> Find contractors
            </Link>
          </div>
        </div>
      </section>

      <VerificationCard
        status={company.verification_status}
        note={company.verification_note}
        requestedAt={company.verification_requested_at}
        gst={company.gst}
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Live requirements" value={live.length} icon={FileText} />
        <StatCard label="New enquiries" value={newCount} icon={Inbox} tone={newCount ? "amber" : "brand"} />
        <StatCard label="Total enquiries" value={inbox.length} icon={Sparkles} tone="moss" />
        <StatCard label="Contractors in touch" value={contacted} icon={Users} tone="ink" />
      </div>

      <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section className="min-w-0">
          <SectionTitle title="Latest enquiries" href="/company/enquiries" link="Open inbox" />
          {inbox.length ? (
            <ul className="space-y-3">
              {inbox.slice(0, 4).map((e) => (
                <li key={e.id} className="min-w-0">
                  <Link
                    href={`/company/enquiries/${e.id}`}
                    className={`block rounded-3xl border bg-white p-4 shadow-sm transition-all active:scale-[0.98] hover:border-stone-300 ${e.unread ? "border-brand-200 ring-1 ring-brand-100" : "border-stone-200"}`}
                  >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 truncate text-sm font-semibold text-ink">
                        {e.unread && <span className="h-2 w-2 shrink-0 rounded-full bg-brand-600" aria-label="New activity" />}
                        {e.direction === "received" ? e.counterpart.name : `You → ${e.counterpart.name}`}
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
            <EmptyState icon={<Inbox className="h-6 w-6" />} title="No enquiries yet" description="When contractors respond to your requirements, they'll appear here." />
          )}
        </section>

        <section className="min-w-0">
          <SectionTitle title="Your requirements" href="/company/requirements" link="Manage" />
          {reqs.length ? (
            <ul className="space-y-3">
              {reqs.slice(0, 4).map((r) => (
                <li key={r.id}>
                  <Link
                    href={r.status === "published" ? `/requirements/${r.id}` : "/company/requirements"}
                    className="block rounded-3xl border border-stone-200 bg-white p-4 shadow-sm transition-all active:scale-[0.98] hover:border-stone-300"
                  >
                    <p className="font-semibold leading-snug text-ink">{r.title}</p>
                    <p className="mt-1 text-xs text-ink-mute">
                      {r.workers} workers · {r.location} · {r.enquiryCount} {r.enquiryCount === 1 ? "enquiry" : "enquiries"} ·{" "}
                      <span className="capitalize">{r.status}</span>
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={<FileText className="h-6 w-6" />}
              title="No requirements yet"
              description="Tell contractors what you need — workers, city and start date."
            />
          )}
        </section>
      </div>

      {recommended.length > 0 && (
        <section>
          <SectionTitle title={company.city ? `Contractors serving ${company.city}` : "Contractors on BizHub"} href="/company/contractors" link="Browse all" />
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {recommended.map((c) => (
              <ContractorCard key={c.id} contractor={c} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
