import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, MapPin } from "lucide-react";
import { ClaimedBadge, VerifiedBadge, RequirementStatusBadge } from "@/components/badges";
import { CATEGORY_MAP } from "@/lib/constants";
import { businessImage, contractorImage } from "@/lib/images";
import type { Company, Contractor, Requirement } from "@/types";

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs font-bold uppercase tracking-[0.08em] text-brand-700">{children}</p>
  );
}

export function ContractorCard({ contractor }: { contractor: Contractor }) {
  const img = contractor.coverImage ? { src: contractor.coverImage, alt: "cover photo" } : contractorImage(contractor.services, contractor.id);
  const primary = contractor.services[0] ? (CATEGORY_MAP[contractor.services[0]] ?? contractor.services[0]) : "Services";
  return (
    <Link
      href={`/contractors/${contractor.id}`}
      className="group flex flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white transition-all active:scale-[0.98] hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-[0_16px_40px_rgba(28,25,23,0.10)]"
    >
      <span className="relative block h-44 overflow-hidden bg-cream">
        <Image
          src={img.src}
          alt={`${contractor.businessName} — ${img.alt}`}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          loading="lazy"
          unoptimized={!!contractor.coverImage}
        />
      </span>
      <span className="flex flex-1 flex-col p-5">
        <Eyebrow>{primary}</Eyebrow>
        <span className="mt-1.5 font-display text-[19px] font-semibold leading-snug tracking-tight text-ink">
          {contractor.businessName}
        </span>
        <span className="mt-1 flex items-center gap-1 text-[13px] text-ink-mute">
          <MapPin size={13} aria-hidden="true" /> {contractor.locations.join(" · ")}
        </span>
        <span className="mt-3 text-[13px] leading-relaxed text-ink-soft">
          Up to <strong className="font-semibold text-ink">{contractor.workerCapacity} workers</strong>
          {" · "}{contractor.experienceYears} yrs experience
        </span>
        <span className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-stone-100 pt-3.5">
          <VerifiedBadge status={contractor.verificationStatus} />
          <ClaimedBadge status={contractor.claimStatus} />
          <span className="ml-auto inline-flex items-center gap-1 text-[13px] font-semibold text-ink group-hover:text-brand-700">
            View profile <ArrowRight size={14} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
          </span>
        </span>
      </span>
    </Link>
  );
}

export function CompanyCard({ company, openCount }: { company: Company; openCount?: number }) {
  const stock = businessImage(company.id);
  const img = company.coverImage ? { src: company.coverImage, alt: "company banner" } : stock;
  return (
    <Link
      href={`/companies/${company.id}`}
      className="group flex flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white transition-all active:scale-[0.98] hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-[0_16px_40px_rgba(28,25,23,0.10)]"
    >
      <span className="relative block h-44 overflow-hidden bg-cream">
        <Image
          src={img.src}
          alt={`${company.businessName} — ${img.alt}`}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          loading="lazy"
          unoptimized={!!company.coverImage}
        />
      </span>
      <span className="flex flex-1 flex-col p-5">
        <Eyebrow>{company.industry}</Eyebrow>
        <span className="mt-1.5 font-display text-[19px] font-semibold leading-snug tracking-tight text-ink">
          {company.businessName}
        </span>
        <span className="mt-1 flex items-center gap-1 text-[13px] text-ink-mute">
          <MapPin size={13} aria-hidden="true" /> {company.location}
          {typeof openCount === "number" && openCount > 0 && (
            <> · <strong className="font-semibold text-brand-700">{openCount} open {openCount === 1 ? "need" : "needs"}</strong></>
          )}
        </span>
        <span className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-ink-soft">{company.description}</span>
        <span className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-stone-100 pt-3.5">
          <VerifiedBadge status={company.verificationStatus} />
          <ClaimedBadge status={company.claimStatus} />
          <span className="ml-auto inline-flex items-center gap-1 text-[13px] font-semibold text-ink group-hover:text-brand-700">
            View company <ArrowRight size={14} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
          </span>
        </span>
      </span>
    </Link>
  );
}

export function RequirementCard({ requirement, companyName }: { requirement: Requirement; companyName?: string }) {
  return (
    <Link
      href={`/requirements/${requirement.id}`}
      className="group block rounded-3xl border border-stone-200 bg-white p-5 transition-all active:scale-[0.98] hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-[0_16px_40px_rgba(28,25,23,0.10)] sm:p-6"
    >
      <span className="flex items-start justify-between gap-3">
        <Eyebrow>{CATEGORY_MAP[requirement.category] ?? requirement.category}</Eyebrow>
        <RequirementStatusBadge status={requirement.status} />
      </span>
      <span className="mt-2 block font-display text-xl font-semibold leading-snug tracking-tight text-ink">
        {requirement.title}
      </span>
      <span className="mt-1.5 block text-sm text-ink-soft">
        {companyName ?? requirement.companyId} · {requirement.location}
      </span>
      <span className="mt-4 grid grid-cols-3 gap-3 border-t border-stone-100 pt-4">
        <span>
          <span className="block text-xs font-bold uppercase tracking-wider text-ink-mute">Workers</span>
          <span className="mt-0.5 block text-[15px] font-semibold text-ink">{requirement.workersRequired}</span>
        </span>
        <span>
          <span className="block text-xs font-bold uppercase tracking-wider text-ink-mute">Duration</span>
          <span className="mt-0.5 block text-[15px] font-semibold text-ink">{requirement.contractDuration}</span>
        </span>
        <span>
          <span className="block text-xs font-bold uppercase tracking-wider text-ink-mute">Start</span>
          <span className="mt-0.5 block text-[15px] font-semibold text-ink">
            {new Date(requirement.startDate + "T00:00:00").toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
          </span>
        </span>
      </span>
      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-ink group-hover:text-brand-700">
        View requirement <ArrowUpRight size={15} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </span>
    </Link>
  );
}

// Company-facing: "My Requirement" — shows ownership and management actions
export function MyRequirementCard({ requirement }: { requirement: Requirement }) {
  const workers = (requirement as any).workersRequired ?? (requirement as any).quantity ?? "—";
  const location = (requirement as any).location ?? (requirement as any).location_text ?? "—";
  const duration = (requirement as any).contractDuration ?? (requirement as any).duration ?? "—";
  const start = (requirement as any).startDate ?? (requirement as any).start_date ?? "";
  return (
    <Link
      href={`/company/requirements`}
      className="group block rounded-3xl border border-stone-200 bg-white p-5 transition-all active:scale-[0.98] hover:border-ink hover:shadow-[0_8px_24px_rgba(28,25,23,0.08)] sm:p-6"
    >
      <span className="flex items-center justify-between gap-3">
        <Eyebrow>My Requirement · {CATEGORY_MAP[requirement.category] ?? requirement.category ?? "General"}</Eyebrow>
        <RequirementStatusBadge status={requirement.status as any} />
      </span>
      <span className="mt-2 block font-display text-lg font-semibold leading-snug tracking-tight text-ink group-hover:text-brand-700">
        {requirement.title}
      </span>
      <span className="mt-2 grid grid-cols-3 gap-3 border-t border-stone-100 pt-3">
        <span>
          <span className="block text-xs font-bold uppercase tracking-wider text-ink-mute">Workers</span>
          <span className="mt-1 block text-sm font-semibold text-ink">{workers}</span>
        </span>
        <span>
          <span className="block text-xs font-bold uppercase tracking-wider text-ink-mute">Location</span>
          <span className="mt-1 block text-sm font-semibold text-ink">{location}</span>
        </span>
        <span>
          <span className="block text-xs font-bold uppercase tracking-wider text-ink-mute">Duration</span>
          <span className="mt-1 block text-sm font-semibold text-ink">{duration}</span>
        </span>
      </span>
      {start && (
        <span className="mt-3 block text-xs text-ink-mute">
          Start {new Date(start + "T00:00:00").toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
        </span>
      )}
      <span className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3 text-xs font-semibold">
        <span className="inline-flex items-center gap-1 text-brand-700 group-hover:underline">View <ArrowRight size={12} aria-hidden="true" /></span>
        <span className="text-stone-300">·</span>
        <span className="inline-flex items-center gap-1 text-ink-soft group-hover:text-ink">Manage Enquiries <ArrowUpRight size={12} aria-hidden="true" /></span>
      </span>
    </Link>
  );
}

// Contractor-facing: "Company Opportunity" — emphasizes company and sending enquiry
export function OpportunityCard({ requirement, companyName }: { requirement: Requirement; companyName?: string }) {
  const workers = (requirement as any).workersRequired ?? (requirement as any).quantity ?? "—";
  const location = (requirement as any).location ?? (requirement as any).location_text ?? "—";
  const duration = (requirement as any).contractDuration ?? (requirement as any).duration ?? "—";
  const start = (requirement as any).startDate ?? (requirement as any).start_date ?? "";
  return (
    <Link
      href={`/requirements/${requirement.id}`}
      className="group block rounded-3xl border border-stone-200 bg-white p-5 transition-all active:scale-[0.98] hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-[0_16px_40px_rgba(28,25,23,0.10)] sm:p-6"
    >
      <Eyebrow>Opportunity · {CATEGORY_MAP[requirement.category] ?? requirement.category ?? "General"}</Eyebrow>
      <span className="mt-2 block font-display text-lg font-semibold leading-snug tracking-tight text-ink group-hover:text-brand-700">
        {requirement.title}
      </span>
      <span className="mt-1.5 block text-sm font-medium text-ink">
        {companyName ?? (requirement as any).companyId ?? (requirement as any).company_id ?? "Company"} <span className="font-normal text-ink-mute">· {location}</span>
      </span>
      <span className="mt-3 grid grid-cols-3 gap-3 border-t border-stone-100 pt-3">
        <span>
          <span className="block text-xs font-bold uppercase tracking-wider text-ink-mute">Workers</span>
          <span className="mt-1 block text-sm font-semibold text-ink">{workers}</span>
        </span>
        <span>
          <span className="block text-xs font-bold uppercase tracking-wider text-ink-mute">Duration</span>
          <span className="mt-1 block text-sm font-semibold text-ink">{duration}</span>
        </span>
        <span>
          <span className="block text-xs font-bold uppercase tracking-wider text-ink-mute">Start</span>
          <span className="mt-1 block text-sm font-semibold text-ink">{start ? new Date(start + "T00:00:00").toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "—"}</span>
        </span>
      </span>
      <span className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
        <span className="inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1 text-white group-hover:bg-brand-600">View Opportunity <ArrowUpRight size={12} aria-hidden="true" /></span>
        <span className="inline-flex items-center gap-1 rounded-full border border-stone-300 px-3 py-1 text-ink group-hover:border-ink">Send Enquiry <ArrowRight size={12} aria-hidden="true" /></span>
      </span>
    </Link>
  );
}
