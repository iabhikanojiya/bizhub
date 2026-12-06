import { notFound } from "next/navigation";
import Link from "next/link";
import { Factory, MapPin } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/layout/site";
import { VerifiedBadge, ClaimedBadge } from "@/components/badges";
import { EnquiryDialog } from "@/components/enquiry-dialog";
import { ContactPanel } from "@/components/contact-panel";
import { RequirementCard } from "@/components/cards";
import { EmptyState } from "@/components/ui/states";
import { ClaimThisBusiness, canOfferClaim } from "@/components/listing/claim-cta";
import { ContentCard, DetailHero, FactList } from "@/components/listing/detail-parts";
import { businessImage } from "@/lib/images";
import { getCompanyById, isUuid, listOpenRequirements } from "@/lib/data/marketplace";
import { enquiryButtonState, getContactAccess, getMyBusiness } from "@/lib/business";

export const metadata = { title: "Company profile" };

export default async function CompanyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [company, me] = await Promise.all([getCompanyById(id), getMyBusiness()]);
  if (!company) notFound();

  const isOwner = me.kind === "company" && me.company?.id === company.id;
  const [access, openReqs, enquiryState] = await Promise.all([
    getContactAccess("company", company.id, me),
    listOpenRequirements({ companyId: company.id }),
    enquiryButtonState(me, "company", company.id),
  ]);
  const img = businessImage(company.id);
  const here = `/companies/${company.id}`;

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main className="pb-20">
        <DetailHero
          back={{ href: "/companies", label: "All companies" }}
          image={company.coverImage
            ? { src: company.coverImage, alt: `${company.businessName} — company banner`, unoptimized: true }
            : { src: img.src, alt: `${company.businessName} — ${img.alt}` }}
          eyebrow={company.industry || "Company"}
          title={company.businessName}
          meta={
            <>
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={16} aria-hidden="true" /> {company.location || "Location not set"}
              </span>
              {company.employeeCount && (
                <span className="inline-flex items-center gap-1.5">
                  <Factory size={16} aria-hidden="true" /> {company.employeeCount} employees
                </span>
              )}
            </>
          }
          badges={
            <>
              <VerifiedBadge status={company.verificationStatus} />
              <ClaimedBadge status={company.claimStatus} />
            </>
          }
          stats={[
            { label: "Open requirements", value: openReqs.length, hint: "hiring now" },
            { label: "Workers needed", value: openReqs.reduce((n, r) => n + r.workersRequired, 0) || "—", hint: "across open posts" },
          ]}
        />

        <div className="mx-auto mt-6 grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="space-y-6">
            <ContentCard title="About the company">
              <p className="max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">
                {company.description || "This company hasn't added a description yet."}
              </p>
            </ContentCard>
            <section>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">Open requirements</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {openReqs.length ? (
                  openReqs.map((r) => <RequirementCard key={r.id} requirement={r} companyName={company.businessName} />)
                ) : (
                  <div className="md:col-span-2">
                    <EmptyState title="No open requirements right now" description="You can still introduce your business with an enquiry." />
                  </div>
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-[28px] border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-display text-lg font-semibold tracking-tight text-ink">Connect with {company.businessName}</h2>
              <div className="mt-4 space-y-3">
                {isOwner ? (
                  <Link
                    href="/company/profile"
                    className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-ink px-6 text-sm font-semibold text-white hover:bg-ink-soft"
                  >
                    Edit your profile
                  </Link>
                ) : (
                  <EnquiryDialog
                    target={{ kind: "company", id: company.id }}
                    targetName={company.businessName}
                    contextLabel={`${company.industry || "Company"} in ${company.location}. Introduce your services, capacity and the cities you cover.`}
                    viewer={enquiryState}
                    loginNext={here}
                    unclaimed={company.claimStatus !== "claimed"}
                  />
                )}
                <ContactPanel
                  access={isOwner ? { state: "visible", contact: me.kind === "company" && me.contact ? me.contact : { contact_name: null, phone: null, email: null } } : access}
                  title="HR / contact"
                  loginNext={here}
                />
              </div>
            </div>
            <div className="rounded-[28px] border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-display text-lg font-semibold tracking-tight text-ink">Company details</h2>
              <div className="mt-4">
                <FactList
                  items={[
                    { label: "Industry", value: company.industry || "—" },
                    { label: "City", value: company.location || "—" },
                    ...(company.website
                      ? [
                          {
                            label: "Website",
                            value: (
                              <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-brand-700 underline-offset-2 hover:underline">
                                {company.website.replace(/^https?:\/\//, "")}
                              </a>
                            ),
                          },
                        ]
                      : []),
                    { label: "Profile", value: company.claimStatus === "claimed" ? "Managed by the company" : "Listed by BizHub team" },
                  ]}
                />
              </div>
            </div>

            {company.claimStatus !== "claimed" && canOfferClaim(me, "company") && <ClaimThisBusiness kind="company" id={company.id} />}
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
