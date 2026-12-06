import Image from "next/image";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Check, Clock, Phone } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { FormAlert } from "@/components/forms/form-parts";
import { requireAuth } from "@/lib/supabase/auth";
import { getMyBusiness } from "@/lib/business";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { cancelListingClaim } from "./actions";
import { hasGoogleIdentity } from "@/lib/auth/redirects";
import { cn } from "@/lib/utils";
import OnboardingForm from "./OnboardingForm";
import StepForm from "./StepForm";
import PhotoStep from "./PhotoStep";
import { bannerUrl, businessImage } from "@/lib/images";
import { LANDING, STEPS, currentStep, type Role } from "./steps";

export const metadata = { title: "Set up your account" };

const COPY: Record<Role, Record<string, { title: string; text: string }>> = {
  company: {
    business: { title: "Tell us about your company", text: "Your company name and city appear on your public profile." },
    photo: { title: "Add a cover photo", text: "A photo of your plant, office or team makes your card stand out to contractors. You can skip this and add one later." },
    details: { title: "Industry & HR contact", text: "Contractors will reach this person about your manpower requirements." },
    contact: { title: "How can contractors reach you?", text: "Shared only with signed-in members who have completed their profile." },
  },
  contractor: {
    business: { title: "Tell us about your business", text: "Your business name and base city appear on your public profile." },
    photo: { title: "Add a cover photo", text: "A photo of your team or work site makes your card stand out to companies. Skip it and we'll show a photo for your main service; you can change it later." },
    services: { title: "What do you supply?", text: "Companies find you by these services and your worker capacity." },
    coverage: { title: "Where can you work?", text: "Pick every city you can supply workers to." },
    contact: { title: "Who should companies call?", text: "Shared only with signed-in members who have completed their profile." },
  },
};

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ role?: string; new?: string }> }) {
  const { user, profile } = await requireAuth();
  if (profile.role === "admin") redirect("/admin");

  // Account type: saved role, else the choice made on the login page (URL hint, then cookie)
  const { role: hintParam, new: newParam } = await searchParams;
  const hintCookie = (await cookies()).get("wb_role")?.value;
  const hint = hintParam === "contractor" || hintParam === "company" ? hintParam : hintCookie === "contractor" ? "contractor" : "company";
  const role: Role = (profile.role as Role | null) ?? hint;

  const me = await getMyBusiness();
  const step = profile.role ? currentStep(me) : "business";
  if (step === "done") redirect(LANDING[role]);

  // A request to claim a team-added listing (sent from the "Is this your business?" step)
  let claim: { business_name: string | null; city: string | null; phone: string; status: "pending" | "rejected" } | null = null;
  if (profile.role && step === "business") {
    const { data } = await (await createClient()).rpc("my_listing_claim");
    claim = data?.[0] ?? null;
  }
  const skipMatch = newParam === "1" || claim?.status === "rejected";

  const steps = STEPS[role];
  const index = steps.findIndex((s) => s.id === step);
  const copy = COPY[role][step];
  const blocked = !profile.role && !hasGoogleIdentity(user);

  const contact = me.kind === "company" || me.kind === "contractor" ? me.contact : null;
  const defaults = {
    industry: me.kind === "company" ? (me.company?.industry ?? "") : "",
    contactName: contact?.contact_name ?? profile.full_name ?? "",
    phone: (contact?.phone ?? "").replace(/^\+91/, ""),
    email: contact?.email ?? profile.email ?? "",
    services: me.kind === "contractor" ? me.services : [],
    workerCapacity: me.kind === "contractor" && me.contractor?.worker_capacity ? String(me.contractor.worker_capacity) : "",
    serviceCities:
      me.kind === "contractor" ? (me.contractor?.service_cities?.length ? me.contractor.service_cities : me.contractor?.city ? [me.contractor.city] : []) : [],
  };

  return (
    <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-3 lg:p-3">
      <main className="relative flex min-h-dvh flex-col overflow-hidden lg:min-h-0">
        <div
          className="pointer-events-none absolute inset-0 [background-image:radial-gradient(#d4d8de_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
          aria-hidden="true"
        />
        <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-brand-500/15 blur-3xl" aria-hidden="true" />
        <header className="relative flex items-center justify-between px-5 pt-5 sm:px-8 sm:pt-6">
          <Logo compact />
          <div className="w-32">
            <LogoutButton />
          </div>
        </header>

        <div className="relative flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-[460px]">
            {/* Progress */}
            <div className="flex items-center justify-between gap-3">
              <p className="inline-flex rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-brand-700">
                Step {index + 1} of {steps.length}
              </p>
              <p className="text-sm font-medium text-ink-mute">{role === "company" ? "Company account" : "Contractor account"}</p>
            </div>
            <div className="mt-4 flex gap-1.5" aria-hidden="true">
              {steps.map((s, i) => (
                <span key={s.id} className={cn("h-1.5 flex-1 rounded-full", i <= index ? "bg-brand-600" : "bg-stone-200")} />
              ))}
            </div>

            <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight text-ink sm:text-[34px]">{copy.title}</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-mute">{copy.text}</p>

            {blocked ? (
              <div className="mt-6">
                <FormAlert>BizHub accounts are set up with Google sign-in. Please log out and continue with Google.</FormAlert>
              </div>
            ) : step === "business" && claim?.status === "pending" ? (
              <ClaimPending name={claim.business_name} city={claim.city} phone={claim.phone} />
            ) : step === "business" ? (
              <>
                {claim?.status === "rejected" && (
                  <div className="mt-6">
                    <FormAlert>
                      We couldn&apos;t confirm that {claim.business_name ?? "that listing"} is yours. Create your own listing below, or contact us if you think this is a mistake.
                    </FormAlert>
                  </div>
                )}
                <OnboardingForm role={role} defaultName="" skipMatch={skipMatch} />
              </>
            ) : step === "photo" && me.kind === "company" && me.company ? (
              <PhotoStep
                kind="company"
                ownerId={me.company.id}
                name={me.company.name ?? ""}
                currentUrl={bannerUrl(me.company.cover_image_url, "company")}
                fallback={businessImage(me.company.id)}
              />
            ) : step === "photo" && me.kind === "contractor" && me.contractor ? (
              <PhotoStep
                kind="contractor"
                ownerId={me.contractor.id}
                name={me.contractor.business_name ?? ""}
                currentUrl={bannerUrl(me.contractor.cover_image_url, "contractor")}
              />
            ) : (
              <StepForm role={role} step={step} defaults={defaults} isLast={index === steps.length - 1} />
            )}
          </div>
        </div>
      </main>

      <aside className="relative hidden overflow-hidden rounded-3xl bg-ink lg:flex lg:min-h-[calc(100dvh-24px)] lg:flex-col lg:justify-end lg:p-12">
        <Image
          src={role === "company" ? "/images/block-office.jpg" : "/images/cat-manpower.jpg"}
          alt=""
          fill
          priority
          sizes="50vw"
          className="object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 to-ink/10" aria-hidden="true" />
        <div className="relative max-w-md">
          <h2 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-white">
            {role === "company" ? "A couple of minutes to your first contractor." : "A couple of minutes to your first opportunity."}
          </h2>
          <ol className="mt-8 space-y-3">
            {steps.map((s, i) => {
              const done = i < index;
              const current = i === index;
              return (
                <li
                  key={s.id}
                  className={cn(
                    "flex items-center gap-4 rounded-2xl border p-4 backdrop-blur-md",
                    current ? "border-white/30 bg-white/15" : "border-white/10 bg-white/5",
                  )}
                  aria-current={current ? "step" : undefined}
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                      done ? "bg-emerald-500 text-white" : current ? "bg-brand-600 text-white" : "bg-white/15 text-white/70",
                    )}
                  >
                    {done ? <Check size={18} aria-hidden="true" /> : i + 1}
                  </span>
                  <span>
                    <span className={cn("block font-semibold", current || done ? "text-white" : "text-white/70")}>{s.title}</span>
                    <span className="block text-sm text-white/60">{s.subtitle}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </aside>
    </div>
  );
}

/** Waiting for the BizHub team to confirm a claim request. */
function ClaimPending({ name, city, phone }: { name: string | null; city: string | null; phone: string }) {
  return (
    <div className="mt-8 space-y-5">
      <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-amber-800">
          <Clock size={13} aria-hidden="true" /> Request sent
        </p>
        <p className="mt-3 font-display text-xl font-semibold text-ink">{name ?? "Your business"}</p>
        {city && <p className="text-sm text-ink-mute">{city}</p>}
        <p className="mt-4 flex items-start gap-2 text-[15px] leading-relaxed text-ink-soft">
          <Phone size={16} className="mt-1 shrink-0 text-brand-600" aria-hidden="true" />
          <span>
            The BizHub team will call you on <span className="font-semibold text-ink">{phone}</span> to confirm it&apos;s your business, usually within one working day.
            Once confirmed, the listing is linked to this account and you can finish setting it up.
          </span>
        </p>
      </div>
      <form action={cancelListingClaim}>
        <Button type="submit" variant="outline" size="lg" className="w-full">Cancel request and create a new listing</Button>
      </form>
    </div>
  );
}
