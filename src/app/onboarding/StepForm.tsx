"use client";

import { useActionState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChipSelect } from "@/components/ui/chip-select";
import { FormAlert } from "@/components/forms/form-parts";
import { CATEGORIES, INDUSTRIES, LOCATIONS } from "@/lib/constants";
import { saveOnboardingStep, type StepState } from "./actions";
import type { Role, StepId } from "./steps";

export type StepDefaults = {
  industry?: string;
  contactName?: string;
  phone?: string;
  email?: string;
  services?: string[];
  workerCapacity?: string;
  serviceCities?: string[];
};

export default function StepForm({ role, step, defaults, isLast }: { role: Role; step: StepId; defaults: StepDefaults; isLast: boolean }) {
  const [state, action, pending] = useActionState<StepState, FormData>(saveOnboardingStep, { error: null, fieldErrors: {}, attempt: 0 });
  const fe = state.fieldErrors;
  const v = { ...defaults, ...(state.values as StepDefaults | undefined) };

  return (
    <form key={state.attempt} action={action} className="mt-8 space-y-6" noValidate>
      <input type="hidden" name="step" value={step} />
      {state.error && <FormAlert>{state.error}</FormAlert>}

      {role === "company" && step === "details" && (
        <>
          <Field label="Industry" required error={fe.industry}>
            <Select name="industry" defaultValue={v.industry || undefined}>
              <SelectTrigger aria-label="Industry">
                <SelectValue placeholder="Select your industry" />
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
          <Field label="HR / contact person" required error={fe.contactName} hint="The person contractors should speak to about your requirements">
            <Input name="contactName" defaultValue={v.contactName} placeholder="e.g. Priya Sharma (HR Manager)" autoComplete="name" />
          </Field>
        </>
      )}

      {role === "company" && step === "contact" && (
        <>
          <Field label="Phone" required error={fe.phone} hint="10-digit mobile number">
            <Input name="phone" defaultValue={v.phone} inputMode="tel" placeholder="98765 43210" autoComplete="tel" />
          </Field>
          <Field label="Work email" required error={fe.email}>
            <Input name="email" type="email" defaultValue={v.email} placeholder="hr@company.com" autoComplete="email" />
          </Field>
        </>
      )}

      {role === "contractor" && step === "services" && (
        <>
          <ChipSelect
            name="services"
            legend="Services you offer"
            required
            options={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))}
            defaultValue={(v.services as string[]) ?? []}
            error={fe.services}
          />
          <Field label="Worker capacity" required error={fe.workerCapacity} hint="Maximum workers you can supply at once">
            <Input name="workerCapacity" type="number" min={1} inputMode="numeric" defaultValue={v.workerCapacity} placeholder="e.g. 120" />
          </Field>
        </>
      )}

      {role === "contractor" && step === "coverage" && (
        <ChipSelect
          name="serviceCities"
          legend="Cities you can supply workers to"
          required
          options={LOCATIONS.map((l) => ({ value: l, label: l }))}
          defaultValue={(v.serviceCities as string[]) ?? []}
          error={fe.serviceCities}
        />
      )}

      {role === "contractor" && step === "contact" && (
        <>
          <Field label="Contact person" required error={fe.contactName}>
            <Input name="contactName" defaultValue={v.contactName} placeholder="e.g. Ravi Patel (Owner)" autoComplete="name" />
          </Field>
          <Field label="Phone" required error={fe.phone} hint="Companies will call this number about work">
            <Input name="phone" defaultValue={v.phone} inputMode="tel" placeholder="98765 43210" autoComplete="tel" />
          </Field>
        </>
      )}

      <Button type="submit" variant="accent" size="lg" className="w-full" disabled={pending} aria-busy={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {pending ? "Saving…" : isLast ? "Finish setup" : "Continue"} {!pending && <ArrowRight aria-hidden="true" />}
      </Button>
    </form>
  );
}
