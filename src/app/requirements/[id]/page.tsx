import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/layout/site";
import { RequirementStatusBadge } from "@/components/badges";
import { EnquiryDialog } from "@/components/enquiry-dialog";
import { ContactPanel } from "@/components/contact-panel";
import { ContentCard, DetailHero, FactList } from "@/components/listing/detail-parts";
import { CATEGORY_MAP } from "@/lib/constants";
import { CATEGORY_IMAGES, businessImage } from "@/lib/images";
import { formatDate } from "@/lib/format";
import { getCompanyById, getRequirementById, isUuid } from "@/lib/data/marketplace";
import { enquiryButtonState, getContactAccess, getMyBusiness } from "@/lib/business";

export const metadata = { title: "Requirement" };

export default async function RequirementDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [req, me] = await Promise.all([getRequirementById(id), getMyBusiness()]);
  if (!req) notFound();

  const isOwner = me.kind === "company" && me.company?.id === req.companyId;
  if (req.status !== "published" && !isOwner && me.kind !== "admin") notFound();

  const [company, access, enquiryState] = await Promise.all([
    getCompanyById(req.companyId),
    getContactAccess("requirement", req.id, me),
    enquiryButtonState(me, "requirement", req.id),
  ]);
  const serviceLabel = CATEGORY_MAP[req.category] ?? "Service";
  const img = CATEGORY_IMAGES[req.category] ?? businessImage(req.id);
  const here = `/requirements/${req.id}`;

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main className="pb-20">
        <DetailHero
          back={{ href: "/requirements", label: "All opportunities" }}
          image={{ src: img.src, alt: img.alt }}
          eyebrow={serviceLabel}
          title={req.title}
          meta={
            <>
              {company && (
                <Link href={`/companies/${company.id}`} className="font-semibold text-ink underline-offset-2 hover:underline">
                  {company.businessName}
                </Link>
              )}
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={16} aria-hidden="true" /> {req.location}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={16} aria-hidden="true" /> Posted {formatDate(req.createdAt)}
              </span>
            </>
          }
          badges={<RequirementStatusBadge status={req.status} />}
          stats={[
            { label: "Workers needed", value: req.workersRequired || "—" },
            { label: "Duration", value: <span className="text-lg">{req.contractDuration || "—"}</span> },
            { label: "Start date", value: <span className="text-lg">{req.startDate ? formatDate(req.startDate) : "Flexible"}</span> },
          ]}
        />

        <div className="mx-auto mt-6 grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="space-y-6">
            <ContentCard title="Job details">
              <p className="max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">{req.description || "No further details provided."}</p>
            </ContentCard>
            {company && (
              <ContentCard title="About the company">
                <p className="max-w-2xl text-[15px] leading-relaxed text-ink-soft">{company.description || `${company.businessName} is a ${company.industry ? `${company.industry.toLowerCase()} business` : "business"} in ${company.location}.`}</p>
                <Link
                  href={`/companies/${company.id}`}
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-stone-200 bg-white px-5 text-sm font-semibold text-ink shadow-sm transition-colors hover:border-ink hover:bg-ink hover:text-white"
                >
                  View company profile <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </ContentCard>
            )}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-[28px] border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-display text-lg font-semibold tracking-tight text-ink">Interested in this work?</h2>
              <p className="mt-1 text-sm text-ink-mute">Call the HR directly or send an enquiry with your capacity and rates.</p>
              <div className="mt-4 space-y-3">
                {isOwner ? (
                  <Link
                    href="/company/requirements"
                    className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-ink px-6 text-sm font-semibold text-white hover:bg-ink-soft"
                  >
                    Manage your requirements
                  </Link>
                ) : (
                  <EnquiryDialog
                    target={{ kind: "requirement", id: req.id }}
                    targetName={company?.businessName ?? "this company"}
                    contextLabel={`About: ${req.title} · ${req.workersRequired} workers in ${req.location}.`}
                    viewer={enquiryState}
                    loginNext={here}
                    triggerLabel="Apply with enquiry"
                    unclaimed={!!company && company.claimStatus !== "claimed"}
                    placeholder="We can supply 25 trained packing helpers from 5 Oct, both shifts, with PF/ESIC…"
                  />
                )}
                <ContactPanel access={access} title="HR / contact for this job" loginNext={here} />
              </div>
            </div>
            <div className="rounded-[28px] border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-display text-lg font-semibold tracking-tight text-ink">Summary</h2>
              <div className="mt-4">
                <FactList
                  items={[
                    { label: "Service", value: serviceLabel },
                    { label: "City", value: req.location },
                    { label: "Workers", value: req.workersRequired },
                    { label: "Duration", value: req.contractDuration || "—" },
                    { label: "Posted by", value: req.source === "admin" ? "BizHub team" : company?.businessName ?? "Company" },
                  ]}
                />
              </div>
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
