import type { MyBusiness } from "@/lib/business";

export type Role = "company" | "contractor";

export type StepId = "business" | "photo" | "details" | "contact" | "services" | "coverage";

export const STEPS: Record<Role, { id: StepId; title: string; subtitle: string }[]> = {
  company: [
    { id: "business", title: "Your company", subtitle: "Company name and city" },
    { id: "photo", title: "Cover photo", subtitle: "Optional: shown on your card" },
    { id: "details", title: "Industry & HR contact", subtitle: "Who contractors should reach" },
    { id: "contact", title: "Contact details", subtitle: "Phone and work email" },
  ],
  contractor: [
    { id: "business", title: "Your business", subtitle: "Business name and base city" },
    { id: "photo", title: "Cover photo", subtitle: "Optional: shown on your card" },
    { id: "services", title: "Services & capacity", subtitle: "What you supply, how many workers" },
    { id: "coverage", title: "Cities you serve", subtitle: "Where you can send workers" },
    { id: "contact", title: "Contact person", subtitle: "Name and phone number" },
  ],
};

/** After setup, each side lands on the page that matters most to them. */
export const LANDING: Record<Role, string> = {
  company: "/company/contractors",
  contractor: "/contractor/companies",
};

const filled = (v: unknown) => (Array.isArray(v) ? v.length > 0 : typeof v === "number" ? v > 0 : !!String(v ?? "").trim());

/** First step that still has missing data, or "done". */
export function currentStep(me: MyBusiness): StepId | "done" {
  if (me.kind === "company") {
    if (!me.company) return "business";
    if (!me.company.banner_step_done) return "photo";
    if (!filled(me.company.industry) || !filled(me.contact?.contact_name)) return "details";
    if (!filled(me.contact?.phone) || !filled(me.contact?.email)) return "contact";
    return "done";
  }
  if (me.kind === "contractor") {
    if (!me.contractor) return "business";
    if (!me.contractor.banner_step_done) return "photo";
    if (!filled(me.services) || !filled(me.contractor.worker_capacity ?? 0)) return "services";
    if (!filled(me.contractor.service_cities)) return "coverage";
    if (!filled(me.contact?.contact_name) || !filled(me.contact?.phone)) return "contact";
    return "done";
  }
  return "business";
}
