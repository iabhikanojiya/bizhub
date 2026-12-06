import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2, Clock, MapPin } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/forms/form-parts";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/auth";
import { getMyBusiness } from "@/lib/business";
import { isUuid } from "@/lib/data/marketplace";
import { ClaimSignIn, SwitchAccount } from "@/app/claim/[token]/ClaimButtons";
import { ClaimRequestForm } from "./ClaimRequestForm";

export const metadata = { title: "Claim this listing", robots: { index: false, follow: false } };

/** "Is this your business?" from a team-listed company/contractor page: sign in, then send a claim request. */
export default async function ClaimListingPage({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind: kindParam, id } = await params;
  if ((kindParam !== "company" && kindParam !== "contractor") || !isUuid(id)) notFound();
  const kind = kindParam;
  const noun = kind === "company" ? "company" : "business";
  const here = `/claim-listing/${kind}/${id}`;

  const supabase = await createClient();
  const listingQuery =
    kind === "company"
      ? supabase.from("companies").select("id, name, city, claimed_by").eq("id", id).maybeSingle()
      : supabase.from("contractors").select("id, name:business_name, city, claimed_by").eq("id", id).maybeSingle();
  const [{ data: listing }, { user, profile }, me] = await Promise.all([listingQuery, getCurrentUser(), getMyBusiness()]);
  if (!listing) notFound();

  const ownsThis = (me.kind === "company" && me.company?.id === id) || (me.kind === "contractor" && me.contractor?.id === id);
  const ownsOther = !ownsThis && ((me.kind === "company" && !!me.company) || (me.kind === "contractor" && !!me.contractor));

  let pendingHere = false;
  if (user && profile?.role && !ownsOther && !ownsThis) {
    const { data } = await supabase.rpc("my_listing_claim");
    const c = data?.[0];
    pendingHere = !!c && c.status === "pending" && c.listing_id === id;
  }

  let body: React.ReactNode;
  if (ownsThis) {
    body = (
      <Button asChild variant="accent" size="lg" className="w-full">
        <Link href={kind === "company" ? "/company/profile" : "/contractor/profile"}>This is your listing. Edit your profile</Link>
      </Button>
    );
  } else if (listing.claimed_by) {
    body = <FormAlert>This {noun} is already managed by its owner. If you think this is a mistake, contact the BizHub team.</FormAlert>;
  } else if (!user || !profile) {
    body = (
      <>
        <ClaimSignIn next={here} kind={kind} />
        <p className="text-center text-sm text-ink-mute">Sign in with the Google account you want to manage this {noun} with.</p>
      </>
    );
  } else if (profile.role === "admin") {
    body = <FormAlert>You&apos;re signed in as the admin. Use the claim link button in Admin to send this listing to its owner.</FormAlert>;
  } else if (profile.role && profile.role !== kind) {
    body = (
      <>
        <FormAlert>{user.email ?? "This account"} is set up as a {profile.role}. Use a different Google account to claim this {kind} listing.</FormAlert>
        <div className="text-center"><SwitchAccount label="Sign out and switch account" /></div>
      </>
    );
  } else if (ownsOther) {
    body = (
      <FormAlert>
        Your account already has its own listing. Contact the BizHub team and we&apos;ll merge it with this one so you keep everything.
      </FormAlert>
    );
  } else if (pendingHere) {
    body = (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="flex items-center gap-1.5 font-semibold"><Clock size={15} aria-hidden="true" /> Request sent</p>
        <p className="mt-1">The BizHub team will call you to confirm, usually within one working day.</p>
      </div>
    );
  } else {
    body = (
      <>
        <ClaimRequestForm kind={kind} id={id} />
        <p className="text-center text-sm text-ink-mute">
          Signed in as <span className="font-semibold text-ink">{user.email}</span>. <SwitchAccount />
        </p>
      </>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="px-5 pt-5 sm:px-8 sm:pt-6">
        <Logo compact />
      </header>
      <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-[460px]">
          <p className="inline-flex rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-brand-700">Claim this listing</p>
          <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink sm:text-[34px]">Is this your {noun}?</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-mute">
            The BizHub team added this listing. Send a claim request and we&apos;ll call to confirm it&apos;s yours, then link it to your account so you can manage it.
          </p>

          <div className="mt-6 flex items-center gap-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
              <Building2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-semibold text-ink">{listing.name}</p>
              {listing.city && (
                <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-mute"><MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {listing.city}</p>
              )}
            </div>
          </div>

          <div className="mt-6 space-y-4">{body}</div>

          <p className="mt-8 text-center text-sm">
            <Link href={`/${kind === "company" ? "companies" : "contractors"}/${id}`} className="font-semibold text-ink-mute hover:text-ink">← Back to the listing</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
