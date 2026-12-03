"use client";

import { useActionState, useEffect } from "react";
import { Building2, Contact, FileText, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { FormAlert, FormSection } from "@/components/forms/form-parts";
import { INDUSTRIES, LOCATIONS } from "@/lib/constants";
import { saveCompanyProfile, type ProfileFormState } from "@/lib/actions/profile";

export type CompanyProfileInitial = {
  name: string;
  industry: string;
  city: string;
  contactName: string;
  phone: string;
  email: string;
  address: string;
  website: string;
  employeeCount: string;
  gst: string;
  description: string;
};

const EMPLOYEE_BANDS = ["1–50", "51–200", "201–500", "501–1000", "1000+"];

export function CompanyProfileForm({ initial, next, setup }: { initial: CompanyProfileInitial; next?: string; setup?: boolean }) {
  const [state, action, pending] = useActionState<ProfileFormState, FormData>(saveCompanyProfile, {
    ok: false,
    error: null,
    fieldErrors: {},
    attempt: 0,
  });
  const fe = state.fieldErrors;
  // After a failed submit, re-render with what the user typed
  const v = { ...initial, ...(state.values as Partial<CompanyProfileInitial> | undefined) };

  useEffect(() => {
    if (state.ok) toast.success("Company profile saved");
  }, [state]);

  return (
    <form key={state.attempt} action={action} className="space-y-5" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      {state.error && <FormAlert>{state.error}</FormAlert>}

      <FormSection title="Company details" description="Shown on your public company profile." icon={<Building2 size={20} />}>
        <Field label="Company name" required error={fe.name} className="sm:col-span-2">
          <Input name="name" defaultValue={v.name} placeholder="e.g. Shree Balaji Foods Pvt. Ltd." autoComplete="organization" />
        </Field>
        <Field label="Industry" required error={fe.industry}>
          <Select name="industry" defaultValue={v.industry || undefined}>
            <SelectTrigger aria-label="Industry">
              <SelectValue placeholder="Select industry" />
            </SelectTrigger>
            <SelectContent>
              {INDUSTRIES.map((i) => (
                <SelectItem key={i} value={i}>
                  {i}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="City" required error={fe.city}>
          <Select name="city" defaultValue={v.city || undefined}>
            <SelectTrigger aria-label="City">
              <SelectValue placeholder="Select city" />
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
      </FormSection>

      <FormSection
        title="HR / contact person"
        description="Contractors use this to reach you about your job posts."
        icon={<Contact size={20} />}
        privateNote="Only signed-in members with complete profiles"
      >
        <Field label="Contact person name" required error={fe.contactName} className="sm:col-span-2">
          <Input name="contactName" defaultValue={v.contactName} placeholder="e.g. Priya Sharma (HR Manager)" autoComplete="name" />
        </Field>
        <Field label="Phone" required error={fe.phone} hint="10-digit mobile number">
          <Input name="phone" defaultValue={v.phone} inputMode="tel" placeholder="98765 43210" autoComplete="tel" />
        </Field>
        <Field label="Work email" required error={fe.email}>
          <Input name="email" type="email" defaultValue={v.email} placeholder="hr@company.com" autoComplete="email" />
        </Field>
      </FormSection>

      <FormSection title="More about your company" description="Optional, but helps contractors understand your needs." icon={<FileText size={20} />}>
        <Field label="About the company" error={fe.description} className="sm:col-span-2">
          <Textarea
            name="description"
            defaultValue={v.description}
            rows={4}
            placeholder="What you make or handle, shifts, typical manpower needs…"
          />
        </Field>
        <Field label="Address" error={fe.address} className="sm:col-span-2">
          <Input name="address" defaultValue={v.address} placeholder="Plot / unit, area, city" autoComplete="street-address" />
        </Field>
        <Field label="Company size" error={fe.employeeCount}>
          <Select name="employeeCount" defaultValue={v.employeeCount || undefined}>
            <SelectTrigger aria-label="Company size">
              <SelectValue placeholder="Number of employees" />
            </SelectTrigger>
            <SelectContent>
              {EMPLOYEE_BANDS.map((b) => (
                <SelectItem key={b} value={b}>
                  {b} employees
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Website" error={fe.website}>
          <Input name="website" defaultValue={v.website} placeholder="https://" inputMode="url" autoComplete="url" />
        </Field>
        <Field label="GST number" error={fe.gst}>
          <Input name="gst" defaultValue={v.gst} placeholder="22AAAAA0000A1Z5" autoCapitalize="characters" />
        </Field>
      </FormSection>

      <div className="sticky bottom-24 z-10 flex flex-col-reverse gap-3 rounded-3xl border border-stone-200 bg-white/90 p-4 shadow-[0_12px_40px_-16px_rgba(22,25,29,0.3)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between lg:bottom-4">
        <p className="text-sm text-ink-mute">Fields marked * are required to post requirements.</p>
        <Button type="submit" variant="accent" size="lg" disabled={pending} aria-busy={pending}>
          {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Save aria-hidden="true" />}
          {pending ? "Saving…" : setup ? "Save and continue" : "Save profile"}
        </Button>
      </div>
    </form>
  );
}
