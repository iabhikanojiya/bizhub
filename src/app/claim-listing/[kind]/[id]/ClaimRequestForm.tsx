"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { FormAlert } from "@/components/forms/form-parts";
import { requestListingClaim, type ClaimRequestState } from "@/app/onboarding/actions";

/** Phone number + "send request". On success the action opens onboarding, which shows "Request sent". */
export function ClaimRequestForm({ kind, id }: { kind: "company" | "contractor"; id: string }) {
  const [state, action, pending] = useActionState<ClaimRequestState, FormData>(requestListingClaim, { error: null });
  return (
    <form action={action} className="space-y-4">
      {state.error && <FormAlert>{state.error}</FormAlert>}
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="listingId" value={id} />
      <Field label="Your mobile number" required hint="We'll call to confirm it's your business, then link the listing to your account.">
        <Input name="phone" inputMode="tel" autoComplete="tel" placeholder="98765 43210" required />
      </Field>
      <Button type="submit" variant="accent" size="lg" className="w-full" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {pending ? "Sending…" : "Send claim request"}
      </Button>
    </form>
  );
}
