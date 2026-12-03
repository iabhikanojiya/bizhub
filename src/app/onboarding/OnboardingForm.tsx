"use client";

import { useActionState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormAlert } from "@/components/forms/form-parts";
import { LOCATIONS } from "@/lib/constants";
import { completeOnboarding, type OnboardingState } from "./actions";

/** Step 1 — business name + city. The account type comes from the choice made on the login page. */
export default function OnboardingForm({ role, defaultName }: { role: "company" | "contractor"; defaultName: string }) {
  const [state, formAction, pending] = useActionState<OnboardingState, FormData>(completeOnboarding, { error: null });
  const isCompany = role === "company";

  return (
    <form action={formAction} className="mt-8 space-y-6">
      {state.error && <FormAlert>{state.error}</FormAlert>}
      <input type="hidden" name="role" value={role} />

      <Field label={isCompany ? "Company name" : "Business name"} required>
        <Input
          name="businessName"
          defaultValue={defaultName}
          placeholder={isCompany ? "e.g. Shree Balaji Foods" : "e.g. Shakti Workforce Services"}
          required
          minLength={2}
          maxLength={120}
          autoComplete="organization"
        />
      </Field>

      <Field label={isCompany ? "City" : "Base city"} required>
        <Select name="city" required>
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

      <Button type="submit" variant="accent" size="lg" className="w-full" disabled={pending} aria-busy={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {pending ? "Saving…" : "Continue"} {!pending && <ArrowRight aria-hidden="true" />}
      </Button>
    </form>
  );
}
