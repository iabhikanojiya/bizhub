import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/page-parts";
import { CompletionCard } from "@/components/forms/form-parts";
import { CompanyProfileForm } from "@/components/forms/company-profile-form";
import { getMyBusiness } from "@/lib/business";
import { BannerUpload } from "@/components/forms/banner-upload";
import { bannerUrl, businessImage } from "@/lib/images";

export const metadata = { title: "Company profile" };

const REQUIRED = ["Company name", "Industry", "City", "HR / contact person", "Contact phone", "Contact email"];
const localPhone = (p: string | null | undefined) => (p ? p.replace(/^\+91/, "") : "");

export default async function CompanyProfilePage({ searchParams }: { searchParams: Promise<{ setup?: string; next?: string }> }) {
  const me = await getMyBusiness();
  if (me.kind !== "company") redirect("/login");
  if (!me.company) redirect("/onboarding");
  const { setup, next } = await searchParams;
  const isSetup = setup === "1";
  const c = me.company;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        eyebrow={isSetup ? "Step 2 of 2" : "Company profile"}
        title={isSetup ? "Finish setting up your company" : "Your company profile"}
        description="These details let contractors find you and contact the right person about your manpower needs."
      />
      <CompletionCard required={REQUIRED} missing={me.missing} title="Complete your profile" unlocks="post requirements and view contractor contacts" />
      <BannerUpload kind="company" ownerId={c.id} name={c.name ?? ""} currentUrl={bannerUrl(c.cover_image_url, "company")} fallback={businessImage(c.id)} />
      <CompanyProfileForm
        setup={isSetup}
        next={next && /^\/(?!\/)/.test(next) && ["/company", "/requirements/", "/companies/", "/contractors/"].some((p) => next.startsWith(p)) ? next : isSetup ? "/company" : undefined}
        initial={{
          name: c.name ?? "",
          industry: c.industry ?? "",
          city: c.city ?? "",
          contactName: me.contact?.contact_name ?? "",
          phone: localPhone(me.contact?.phone),
          email: me.contact?.email ?? me.email ?? "",
          address: c.address ?? "",
          website: c.website ?? "",
          employeeCount: c.employee_count ?? "",
          gst: c.gst ?? "",
          description: c.description ?? "",
        }}
      />
    </div>
  );
}
