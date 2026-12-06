"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type ClaimState = { error: string | null };

const MESSAGES: Record<string, string> = {
  invalid: "This claim link isn't valid. Please ask the BizHub team for a new one.",
  expired: "This claim link has expired. Please ask the BizHub team for a new one.",
  used: "This claim link has already been used.",
  revoked: "This claim link was replaced by a newer one. Please use the latest link you received.",
  taken: "This business is already managed by another account.",
  already_owner:
    "Your account already has its own business listing. Contact the BizHub team and we'll merge it with this one.",
  wrong_role: "This Google account is set up as a different account type. Sign in with another Google account to claim this listing.",
};

/** Signed-in owner takes over the team-added listing the link points to (the database checks every rule). */
export async function claimListing(token: string, _prev: ClaimState, _formData: FormData): Promise<ClaimState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/claim/${token}`);

  const { data, error } = await supabase.rpc("redeem_claim_invite", { p_token: token });
  if (error) {
    console.error("redeem_claim_invite failed", error.message);
    return { error: "We couldn't claim this listing. Please make sure you signed in with Google and try again." };
  }
  if (data !== "claimed") {
    return { error: MESSAGES[data] ?? MESSAGES.invalid };
  }

  revalidatePath("/contractors", "layout");
  revalidatePath("/companies", "layout");
  // Onboarding picks up the listing and asks only for what's still missing
  redirect("/onboarding");
}
