import Link from "next/link";
import { ArrowRight, Clock, Lock } from "lucide-react";
import type { ContactAccess } from "@/lib/business";
import { ContactDetails } from "@/components/contact-details";
import { ContactReveal } from "@/components/contact-reveal";

/** Contact details for a business or job post, or a locked state explaining how to unlock them. */
export function ContactPanel({
  access,
  title = "Contact",
  loginNext,
}: {
  access: ContactAccess;
  title?: string;
  loginNext: string;
}) {
  if (access.state === "visible") return <ContactDetails contact={access.contact} title={title} />;
  if (access.state === "hidden") return <ContactReveal kind={access.kind} id={access.id} remaining={access.remaining} limit={access.limit} title={title} />;
  if (access.state === "limit") return <ContactLimit limit={access.limit} />;

  const anon = access.state === "anon";
  return (
    <div className="rounded-3xl border border-stone-200 bg-paper p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-ink-soft shadow-sm" aria-hidden="true">
          <Lock size={18} />
        </span>
        <div>
          <p className="font-semibold text-ink">Contact details are private</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">
            {anon
              ? "Log in with a company or contractor account to see the phone number and email."
              : "Complete your profile to see phone numbers and emails of businesses on WorkBridge."}
          </p>
        </div>
      </div>
      <Link
        href={anon ? `/login?next=${encodeURIComponent(loginNext)}` : `${access.profileHref}?next=${encodeURIComponent(loginNext)}`}
        className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-ink-soft"
      >
        {anon ? "Log in to view contact" : "Complete your profile"} <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}

export function ContactLimit({ limit }: { limit: number }) {
  return (
    <div className="rounded-3xl border border-amber-200 bg-amber-50 p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-amber-700 shadow-sm" aria-hidden="true">
          <Clock size={18} />
        </span>
        <div>
          <p className="font-semibold text-ink">Daily limit reached</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">
            You can reveal {limit} new businesses&apos; contact details per day. Contacts you&apos;ve already revealed stay visible.
            Try again tomorrow, or send an enquiry: businesses you&apos;ve written to don&apos;t count.
          </p>
        </div>
      </div>
    </div>
  );
}
