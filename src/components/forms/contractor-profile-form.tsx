"use client";

import { useActionState, useEffect } from "react";
import { Contact, FileText, HardHat, Loader2, MapPin, Save } from "lucide-react";
import { toast } from "sonner";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ChipSelect } from "@/components/ui/chip-select";
import { FormAlert, FormSection } from "@/components/forms/form-parts";
import { CATEGORIES, INDUSTRIES, LOCATIONS } from "@/lib/constants";
import { saveContractorProfile, type ProfileFormState } from "@/lib/actions/profile";

export type ContractorProfileInitial = {
  businessName: string;
  city: string;
  services: string[];
  serviceCities: string[];
  workerCapacity: string;
  contactName: string;
  phone: string;
  email: string;
  experienceYears: string;
  industriesServed: string[];
  address: string;
  gst: string;
  description: string;
};

const SERVICE_OPTIONS = CATEGORIES.map((c) => ({ value: c.id, label: c.label }));
const CITY_OPTIONS = LOCATIONS.map((l) => ({ value: l, label: l }));
const INDUSTRY_OPTIONS = INDUSTRIES.map((i) => ({ value: i, label: i }));

export function ContractorProfileForm({ initial, next, setup }: { initial: ContractorProfileInitial; next?: string; setup?: boolean }) {
  const [state, action, pending] = useActionState<ProfileFormState, FormData>(saveContractorProfile, {
    ok: false,
    error: null,
    fieldErrors: {},
    attempt: 0,
  });
  const fe = state.fieldErrors;
  const v = { ...initial, ...(state.values as Partial<ContractorProfileInitial> | undefined) };

  useEffect(() => {
    if (state.ok) toast.success("Business profile saved");
  }, [state]);

  return (
    <form key={state.attempt} action={action} className="space-y-5" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      {state.error && <FormAlert>{state.error}</FormAlert>}

      <FormSection title="Business details" description="Shown on your public contractor profile." icon={<HardHat size={20} />}>
        <Field label="Business name" required error={fe.businessName} className="sm:col-span-2">
          <Input name="businessName" defaultValue={v.businessName} placeholder="e.g. Shakti Workforce Services" autoComplete="organization" />
        </Field>
        <Field label="Base city" required error={fe.city}>
          <Select name="city" defaultValue={v.city || undefined}>
            <SelectTrigger aria-label="Base city">
              <SelectValue placeholder="Where your office is" />
            </SelectTrigger>
            <SelectContent>
              {LOCATIONS.map((l) => (
                <SelectItem key={l} value={l}>
                  {l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Worker capacity" required error={fe.workerCapacity} hint="Max workers you can supply at once">
          <Input name="workerCapacity" type="number" min={1} inputMode="numeric" defaultValue={v.workerCapacity} placeholder="e.g. 120" />
        </Field>
        <div className="sm:col-span-2">
          <ChipSelect
            name="services"
            legend="Services you offer"
            required
            options={SERVICE_OPTIONS}
            defaultValue={v.services}
            error={fe.services}
            hint="Companies find you by these services."
          />
        </div>
      </FormSection>

      <FormSection title="Where you work" description="Cities you can supply workers to." icon={<MapPin size={20} />}>
        <div className="sm:col-span-2">
          <ChipSelect
            name="serviceCities"
            legend="Cities you serve"
            required
            options={CITY_OPTIONS}
            defaultValue={v.serviceCities}
            error={fe.serviceCities}
          />
        </div>
      </FormSection>

      <FormSection
        title="Contact person"
        description="Companies use this to call you about work."
        icon={<Contact size={20} />}
        privateNote="Only signed-in members with complete profiles"
      >
        <Field label="Contact person name" required error={fe.contactName} className="sm:col-span-2">
          <Input name="contactName" defaultValue={v.contactName} placeholder="e.g. Ravi Patel (Owner)" autoComplete="name" />
        </Field>
        <Field label="Phone" required error={fe.phone} hint="10-digit mobile number">
          <Input name="phone" defaultValue={v.phone} inputMode="tel" placeholder="98765 43210" autoComplete="tel" />
        </Field>
        <Field label="Email" error={fe.email}>
          <Input name="email" type="email" defaultValue={v.email} placeholder="you@business.com" autoComplete="email" />
        </Field>
      </FormSection>

      <FormSection title="More about your business" description="Optional, but builds trust with companies." icon={<FileText size={20} />}>
        <Field label="About your business" error={fe.description} className="sm:col-span-2">
          <Textarea
            name="description"
            defaultValue={v.description}
            rows={4}
            placeholder="Your team, shifts you cover, compliance (PF/ESIC), clients you've worked with…"
          />
        </Field>
        <Field label="Years of experience" error={fe.experienceYears}>
          <Input name="experienceYears" type="number" min={0} inputMode="numeric" defaultValue={v.experienceYears} placeholder="e.g. 8" />
        </Field>
        <Field label="GST number" error={fe.gst}>
          <Input name="gst" defaultValue={v.gst} placeholder="22AAAAA0000A1Z5" autoCapitalize="characters" />
        </Field>
        <Field label="Office address" error={fe.address} className="sm:col-span-2">
          <Input name="address" defaultValue={v.address} placeholder="Office / unit, area, city" autoComplete="street-address" />
        </Field>
        <div className="sm:col-span-2">
          <ChipSelect name="industriesServed" legend="Industries you've served" options={INDUSTRY_OPTIONS} defaultValue={v.industriesServed} />
        </div>
      </FormSection>

      <div className="sticky bottom-24 z-10 flex flex-col-reverse gap-3 rounded-3xl border border-stone-200 bg-white/90 p-4 shadow-[0_12px_40px_-16px_rgba(22,25,29,0.3)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between lg:bottom-4">
        <p className="text-sm text-ink-mute">Fields marked * are required to contact companies.</p>
        <Button type="submit" variant="accent" size="lg" disabled={pending} aria-busy={pending}>
          {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Save aria-hidden="true" />}
          {pending ? "Saving…" : setup ? "Save and continue" : "Save profile"}
        </Button>
      </div>
    </form>
  );
}
