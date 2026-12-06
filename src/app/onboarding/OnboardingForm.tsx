"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Building2, Loader2, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormAlert } from "@/components/forms/form-parts";
import { LOCATIONS } from "@/lib/constants";
import { completeOnboarding, requestListingClaim, type ClaimRequestState, type ListingMatch, type OnboardingState } from "./actions";

/** Step 1 — business name + city. The account type comes from the choice made on the login page. */
export default function OnboardingForm({
  role,
  defaultName,
  skipMatch = false,
}: {
  role: "company" | "contractor";
  defaultName: string;
  /** Don't ask "Is this your business?" (the user already said none of the matches are theirs) */
  skipMatch?: boolean;
}) {
  const [state, formAction, pending] = useActionState<OnboardingState, FormData>(completeOnboarding, { error: null });
  const isCompany = role === "company";

  if (state.matches?.length && state.values) {
    return <MatchStep role={role} matches={state.matches} values={state.values} createAction={formAction} creating={pending} />;
  }

  return (
    <form action={formAction} className="mt-8 space-y-6">
      {state.error && <FormAlert>{state.error}</FormAlert>}
      <input type="hidden" name="role" value={role} />
      {skipMatch && <input type="hidden" name="skipMatch" value="1" />}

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

/** "Is this your business?" — team-added listings that look like the one being created. */
function MatchStep({
  role,
  matches,
  values,
  createAction,
  creating,
}: {
  role: "company" | "contractor";
  matches: ListingMatch[];
  values: { businessName: string; city: string };
  createAction: (formData: FormData) => void;
  creating: boolean;
}) {
  const [chosen, setChosen] = useState<string | null>(matches.length === 1 ? matches[0].id : null);
  const [claimState, claimAction, claiming] = useActionState<ClaimRequestState, FormData>(requestListingClaim, { error: null });
  const noun = role === "company" ? "company" : "business";

  return (
    <div className="mt-8 space-y-6">
      <div className="rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-800">
        <p className="font-semibold">Is your {noun} already on BizHub?</p>
        <p className="mt-0.5">We found {matches.length === 1 ? "a listing" : "listings"} in {values.city} that look like yours. Claim it to keep everything already on it.</p>
      </div>

      <ul className="space-y-2" role="radiogroup" aria-label={`Listings that may be your ${noun}`}>
        {matches.map((m) => {
          const active = chosen === m.id;
          return (
            <li key={m.id}>
              <button
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setChosen(m.id)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border bg-white p-4 text-left transition-colors ${active ? "border-brand-600 ring-2 ring-brand-600/20" : "border-stone-200 hover:border-stone-300"}`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Building2 size={18} aria-hidden="true" /></span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-ink">{m.name}</span>
                  {m.city && <span className="mt-0.5 flex items-center gap-1 text-sm text-ink-mute"><MapPin size={13} aria-hidden="true" /> {m.city}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {chosen && (
        <form action={claimAction} className="space-y-4">
          {claimState.error && <FormAlert>{claimState.error}</FormAlert>}
          <input type="hidden" name="listingId" value={chosen} />
          <input type="hidden" name="kind" value={role} />
          <Field label="Your mobile number" required hint="We'll call to confirm it's your business, then link the listing to your account.">
            <Input name="phone" inputMode="tel" autoComplete="tel" placeholder="98765 43210" required />
          </Field>
          <Button type="submit" variant="accent" size="lg" className="w-full" disabled={claiming || creating}>
            {claiming ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
            {claiming ? "Sending…" : `Yes, this is my ${noun}`}
          </Button>
        </form>
      )}

      <form action={createAction} className="border-t border-stone-200 pt-5">
        <input type="hidden" name="role" value={role} />
        <input type="hidden" name="businessName" value={values.businessName} />
        <input type="hidden" name="city" value={values.city} />
        <input type="hidden" name="skipMatch" value="1" />
        <Button type="submit" variant="outline" size="lg" className="w-full" disabled={creating || claiming}>
          {creating ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
          {creating ? "Creating…" : `None of these, create “${values.businessName}”`}
        </Button>
      </form>
    </div>
  );
}
