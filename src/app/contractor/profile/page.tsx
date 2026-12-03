import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/page-parts";
import { CompletionCard } from "@/components/forms/form-parts";
import { ContractorProfileForm } from "@/components/forms/contractor-profile-form";
import { getMyBusiness } from "@/lib/business";
import { BannerUpload } from "@/components/forms/banner-upload";
import { bannerUrl, contractorImage } from "@/lib/images";

export const metadata = { title: "Business profile" };

const REQUIRED = ["Business name", "Base city", "Services offered", "Cities you serve", "Worker capacity", "Contact person", "Contact phone"];
const localPhone = (p: string | null | undefined) => (p ? p.replace(/^\+91/, "") : "");

export default async function ContractorProfilePage({ searchParams }: { searchParams: Promise<{ setup?: string; next?: string }> }) {
  const me = await getMyBusiness();
  if (me.kind !== "contractor") redirect("/login");
  if (!me.contractor) redirect("/onboarding");
  const { setup, next } = await searchParams;
  const isSetup = setup === "1";
  const c = me.contractor;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        eyebrow={isSetup ? "Step 2 of 2" : "Business profile"}
        title={isSetup ? "Finish setting up your business" : "Your business profile"}
        description="Companies browse these details to decide who to call. A complete profile also lets you contact companies and send enquiries."
      />
      <CompletionCard required={REQUIRED} missing={me.missing} title="Complete your profile" unlocks="send enquiries and view company contacts" />
      <BannerUpload
        kind="contractor"
        ownerId={c.id}
        name={c.business_name ?? ""}
        currentUrl={bannerUrl(c.cover_image_url, "contractor")}
        fallback={contractorImage(me.services, c.id)}
      />
      <ContractorProfileForm
        setup={isSetup}
        next={next && /^\/(?!\/)/.test(next) && ["/contractor", "/requirements/", "/companies/", "/contractors/"].some((p) => next.startsWith(p)) ? next : isSetup ? "/contractor" : undefined}
        initial={{
          businessName: c.business_name ?? "",
          city: c.city ?? "",
          services: me.services,
          serviceCities: c.service_cities?.length ? c.service_cities : c.city ? [c.city] : [],
          workerCapacity: c.worker_capacity ? String(c.worker_capacity) : "",
          contactName: me.contact?.contact_name ?? "",
          phone: localPhone(me.contact?.phone),
          email: me.contact?.email ?? me.email ?? "",
          experienceYears: c.experience_years != null ? String(c.experience_years) : "",
          industriesServed: c.industries_served ?? [],
          address: c.address ?? "",
          gst: c.gst ?? "",
          description: c.description ?? "",
        }}
      />
    </div>
  );
}
