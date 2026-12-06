import Link from "next/link";
import { ArrowRight, Store } from "lucide-react";
import type { MyBusiness } from "@/lib/business";

/**
 * Who could actually claim a team-listed profile: visitors who aren't signed in, and
 * signed-in users with no listing yet — only on profiles of their own account type.
 */
export function canOfferClaim(me: MyBusiness, kind: "company" | "contractor"): boolean {
  if (me.kind === "anon" || me.kind === "norole") return true;
  if (me.kind === "company") return kind === "company" && !me.company;
  if (me.kind === "contractor") return kind === "contractor" && !me.contractor;
  return false;
}

/** Shown on team-listed profiles: lets the real owner ask to take the listing over. */
export function ClaimThisBusiness({ kind, id }: { kind: "company" | "contractor"; id: string }) {
  return (
    <div className="rounded-[28px] border border-dashed border-stone-300 bg-white p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700" aria-hidden="true">
          <Store size={18} />
        </span>
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight text-ink">Is this your {kind === "company" ? "company" : "business"}?</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-mute">
            The BizHub team added this listing. Claim it to update the details and {kind === "company" ? "post requirements" : "get enquiries"} from your own account.
          </p>
          <Link
            href={`/claim-listing/${kind}/${id}`}
            className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 underline-offset-4 hover:underline"
          >
            Claim this listing <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
