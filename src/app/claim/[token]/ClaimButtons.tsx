"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/forms/form-parts";
import { createClient } from "@/lib/supabase/client";
import { claimListing, type ClaimState } from "./actions";

/** Google sign-in that comes back to this claim link, as the listing's account type. */
export function ClaimSignIn({ next, kind }: { next: string; kind: "company" | "contractor" }) {
  const [redirecting, setRedirecting] = useState(false);

  async function signIn() {
    setRedirecting(true);
    document.cookie = `wb_role=${kind}; path=/; max-age=1800; samesite=lax`;
    const callback = new URL("/auth/callback", window.location.origin);
    callback.searchParams.set("role", kind);
    callback.searchParams.set("next", next);
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback.toString(), queryParams: { prompt: "select_account" } },
    });
    if (error) {
      setRedirecting(false);
      toast.error("We couldn't start Google sign-in. Please try again.");
    }
  }

  return (
    <Button variant="accent" size="lg" className="w-full" onClick={signIn} disabled={redirecting}>
      {redirecting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {redirecting ? "Opening Google…" : "Continue with Google"}
    </Button>
  );
}

/** Signed in: one click takes over the listing. */
export function ClaimConfirm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState<ClaimState, FormData>(claimListing.bind(null, token), { error: null });

  return (
    <form action={formAction} className="space-y-4">
      {state.error && <FormAlert>{state.error}</FormAlert>}
      <Button type="submit" variant="accent" size="lg" className="w-full" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {pending ? "Claiming…" : "Claim this business"}
        {!pending && <ArrowRight className="h-4 w-4" />}
      </Button>
    </form>
  );
}

/** Switch Google accounts without losing the claim link. */
export function SwitchAccount({ label = "Use a different account" }: { label?: string }) {
  const [loading, setLoading] = useState(false);
  return (
    <button
      type="button"
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        await createClient().auth.signOut();
        window.location.reload();
      }}
      className="cursor-pointer text-sm font-semibold text-brand-700 underline-offset-4 hover:underline disabled:opacity-50"
    >
      {loading ? "Signing out…" : label}
    </button>
  );
}
