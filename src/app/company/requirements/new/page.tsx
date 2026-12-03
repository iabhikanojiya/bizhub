import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Lock } from "lucide-react";
import { PageHeader } from "@/components/layout/page-parts";
import { getMyBusiness } from "@/lib/business";
import RequirementForm from "./RequirementForm";

export const metadata = { title: "Post a requirement" };

export default async function NewRequirementPage() {
  const me = await getMyBusiness();
  if (me.kind !== "company") redirect("/login");
  if (!me.company) redirect("/onboarding");

  if (!me.complete) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader eyebrow="Post a requirement" title="One step before you post" />
        <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-10">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-800" aria-hidden="true">
            <Lock size={24} />
          </span>
          <h2 className="mt-5 font-display text-2xl font-semibold tracking-tight text-ink">Complete your company profile</h2>
          <p className="mt-2 max-w-lg leading-relaxed text-ink-soft">
            Contractors need to know who is hiring and whom to contact. Add these details once and they&apos;ll be pre-filled on every post:
          </p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {me.missing.map((m) => (
              <li key={m} className="rounded-full border border-amber-300/60 bg-amber-50 px-3.5 py-1.5 text-sm font-medium text-amber-900">
                {m}
              </li>
            ))}
          </ul>
          <Link
            href="/company/profile?next=/company/requirements/new"
            className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-600 px-6 text-[15px] font-semibold text-white shadow-[0_8px_20px_-8px_rgba(0,110,250,0.6)] transition-colors hover:bg-brand-700"
          >
            Complete profile <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <RequirementForm
      companyName={me.company.name}
      defaultCity={me.company.city ?? ""}
      defaultContact={{
        name: me.contact?.contact_name ?? "",
        phone: (me.contact?.phone ?? "").replace(/^\+91/, ""),
        email: me.contact?.email ?? "",
      }}
    />
  );
}
