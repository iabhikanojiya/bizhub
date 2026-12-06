import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Building2, MapPin, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/forms/form-parts";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/auth";
import { ClaimConfirm, ClaimSignIn, SwitchAccount } from "./ClaimButtons";

export const metadata = { title: "Claim your business", robots: { index: false, follow: false } };

const STATUS_COPY: Record<string, { title: string; text: string }> = {
  expired: { title: "This link has expired", text: "Claim links work for 14 days. Ask the BizHub team to send you a new one." },
  used: { title: "This link has already been used", text: "If you claimed this business, sign in to manage it." },
  revoked: { title: "This link was replaced", text: "A newer link was created for this business. Please use the latest link you received." },
  taken: { title: "This business is already claimed", text: "It's managed by another account. If you think this is a mistake, contact the BizHub team." },
};

export default async function ClaimPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[0-9a-f]{64}$/.test(token)) notFound();

  const supabase = await createClient();
  const [{ data: rows }, { user, profile }] = await Promise.all([
    supabase.rpc("get_claim_invite", { p_token: token }),
    getCurrentUser(),
  ]);
  const invite = rows?.[0];
  if (!invite || invite.status === "invalid") notFound();

  const status = STATUS_COPY[invite.status];
  const kind = invite.kind === "company" ? "company" : "contractor";
  const pitch =
    kind === "company"
      ? "The BizHub team listed your company. Claim it to update your details, post manpower requirements and hear from verified contractors."
      : "The BizHub team listed your business. Claim it to update your details, add photos and reply to enquiries from companies.";

  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <header className="px-5 pt-5 sm:px-8 sm:pt-6">
        <Logo compact />
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-[460px]">
          <p className="inline-flex rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-brand-700">
            Claim your business
          </p>
          <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink sm:text-[34px]">
            {status ? status.title : "Your business is already on BizHub"}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-mute">
            {status
              ? status.text
              : pitch}
          </p>

          <div className="mt-6 flex items-center gap-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
              <Building2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-semibold text-ink">{invite.business_name}</p>
              {invite.city && (
                <p className="mt-0.5 flex items-center gap-1 text-sm text-ink-mute">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {invite.city}
                </p>
              )}
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {status ? (
              <Button asChild variant="outline" size="lg" className="w-full">
                <Link href={invite.status === "used" ? "/login" : "/contact"}>{invite.status === "used" ? "Sign in" : "Contact BizHub"}</Link>
              </Button>
            ) : !user || !profile ? (
              <>
                <ClaimSignIn next={`/claim/${token}`} kind={kind} />
                <p className="text-center text-sm text-ink-mute">Sign in with the Google account you want to manage this business with.</p>
              </>
            ) : profile.role === "admin" ? (
              <FormAlert>You&apos;re signed in as the admin. Open this link in a private window to test it, or send it to the business owner.</FormAlert>
            ) : profile.role && profile.role !== kind ? (
              <>
                <FormAlert>
                  {user.email ?? "This account"} is set up as a {profile.role}. Use a different Google account to claim this {kind} listing.
                </FormAlert>
                <div className="text-center"><SwitchAccount label="Sign out and switch account" /></div>
              </>
            ) : (
              <>
                <ClaimConfirm token={token} />
                <p className="text-center text-sm text-ink-mute">
                  Signed in as <span className="font-semibold text-ink">{user.email}</span>. <SwitchAccount />
                </p>
              </>
            )}
          </div>

          {!status && (
            <ul className="mt-8 space-y-3 border-t border-stone-200 pt-6 text-sm text-ink-soft">
              <li className="flex gap-2.5"><BadgeCheck className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" /> Keep everything already on your listing; no need to start over.</li>
              <li className="flex gap-2.5"><ShieldCheck className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" /> This link is private to you and works only once.</li>
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}
