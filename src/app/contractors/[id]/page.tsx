import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/layout/site";
import { VerifiedBadge, ClaimedBadge } from "@/components/badges";
import { EnquiryDialog } from "@/components/enquiry-dialog";
import { ContactPanel } from "@/components/contact-panel";
import { ClaimThisBusiness, canOfferClaim } from "@/components/listing/claim-cta";
import { ChipList, ContentCard, DetailHero, FactList } from "@/components/listing/detail-parts";
import { CATEGORY_MAP } from "@/lib/constants";
import { contractorImage } from "@/lib/images";
import { getContractorById, isUuid, listOpenRequirements } from "@/lib/data/marketplace";
import { enquiryButtonState, getContactAccess, getMyBusiness } from "@/lib/business";

export const metadata = { title: "Contractor profile" };

export default async function ContractorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [contractor, me] = await Promise.all([getContractorById(id), getMyBusiness()]);
  if (!contractor) notFound();

  const isOwner = me.kind === "contractor" && me.contractor?.id === contractor.id;
  const [access, openWork, enquiryState] = await Promise.all([
    getContactAccess("contractor", contractor.id, me),
    listOpenRequirements({ limit: 20 }),
    enquiryButtonState(me, "contractor", contractor.id),
  ]);
  const matching = openWork.filter((r) => contractor.locations.includes(r.location) && contractor.services.includes(r.category)).slice(0, 3);
  const img = contractorImage(contractor.services, contractor.id);
  const primary = contractor.services[0] ? (CATEGORY_MAP[contractor.services[0]] ?? contractor.services[0]) : "Contractor";
  const here = `/contractors/${contractor.id}`;

  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main className="pb-20">
        <DetailHero
          back={{ href: "/contractors", label: "All contractors" }}
          image={contractor.coverImage
            ? { src: contractor.coverImage, alt: `${contractor.businessName} — cover photo`, unoptimized: true }
            : { src: img.src, alt: `${contractor.businessName} — ${img.alt}` }}
          eyebrow={primary}
          title={contractor.businessName}
          meta={
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={16} aria-hidden="true" /> {contractor.locations.join(" · ") || "Location not set"}
            </span>
          }
          badges={
            <>
              <VerifiedBadge status={contractor.verificationStatus} />
              <ClaimedBadge status={contractor.claimStatus} />
            </>
          }
          stats={[
            { label: "Worker capacity", value: contractor.workerCapacity || "—", hint: "workers at once" },
            { label: "Experience", value: contractor.experienceYears ? `${contractor.experienceYears} yrs` : "—", hint: "in the trade" },
            { label: "Services", value: contractor.services.length, hint: "categories" },
          ]}
        />

        <div className="mx-auto mt-6 grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="space-y-6">
            <ContentCard title="About the business">
              <p className="max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">
                {contractor.description || "This contractor hasn't added a description yet."}
              </p>
            </ContentCard>
            <ContentCard title="Services offered">
              <ChipList items={contractor.services.map((s) => CATEGORY_MAP[s] ?? s)} />
            </ContentCard>
            {contractor.industriesServed.length > 0 && (
              <ContentCard title="Industries served">
                <ChipList items={contractor.industriesServed} />
              </ContentCard>
            )}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-[28px] border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-display text-lg font-semibold tracking-tight text-ink">Connect with {contractor.businessName}</h2>
              <div className="mt-4 space-y-3">
                {isOwner ? (
                  <Link
                    href="/contractor/profile"
                    className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-ink px-6 text-sm font-semibold text-white hover:bg-ink-soft"
                  >
                    Edit your profile
                  </Link>
                ) : (
                  <EnquiryDialog
                    target={{ kind: "contractor", id: contractor.id }}
                    targetName={contractor.businessName}
                    contextLabel={`Contractor in ${contractor.locations.join(", ")}. Describe the work, number of workers, city and start date.`}
                    viewer={enquiryState}
                    loginNext={here}
                    unclaimed={contractor.claimStatus !== "claimed"}
                    placeholder="We need 20 helpers for our Pune plant from next month, two shifts…"
                  />
                )}
                <ContactPanel access={isOwner ? { state: "visible", contact: me.kind === "contractor" && me.contact ? me.contact : { contact_name: null, phone: null, email: null } } : access} title="Contractor contact" loginNext={here} />
              </div>
            </div>

            <div className="rounded-[28px] border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-display text-lg font-semibold tracking-tight text-ink">Business details</h2>
              <div className="mt-4">
                <FactList
                  items={[
                    { label: "Cities served", value: contractor.locations.join(", ") || "—" },
                    { label: "GST", value: contractor.gst ?? "Not provided" },
                    { label: "Profile", value: contractor.claimStatus === "claimed" ? "Managed by the business" : "Listed by BizHub team" },
                  ]}
                />
              </div>
            </div>

            {contractor.claimStatus !== "claimed" && canOfferClaim(me, "contractor") && <ClaimThisBusiness kind="contractor" id={contractor.id} />}

            {matching.length > 0 && (
              <div className="rounded-[28px] border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
                <h2 className="font-display text-lg font-semibold tracking-tight text-ink">Open jobs that fit</h2>
                <ul className="mt-3 space-y-2">
                  {matching.map((r) => (
                    <li key={r.id}>
                      <Link
                        href={`/requirements/${r.id}`}
                        className="group flex items-start justify-between gap-3 rounded-2xl bg-paper p-4 transition-colors hover:bg-brand-50"
                      >
                        <span>
                          <span className="block text-sm font-semibold leading-snug text-ink">{r.title}</span>
                          <span className="mt-1 block text-xs text-ink-mute">
                            {r.companyName} · {r.workersRequired} workers · {r.location}
                          </span>
                        </span>
                        <ArrowUpRight size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-ink-mute group-hover:text-brand-700" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
