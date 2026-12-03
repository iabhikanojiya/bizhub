"use client";

import { useState, useTransition } from "react";
import { Eye, Loader2, Phone } from "lucide-react";
import { toast } from "sonner";
import { ContactDetails } from "@/components/contact-details";
import { revealContact } from "@/lib/actions/contact";
import type { ContactAccess, ContactKind } from "@/lib/business";

/**
 * Contact not revealed yet: one click reveals it (uses one of today's reveals).
 * Revealed contacts stay visible on later visits without counting again.
 */
export function ContactReveal({
  kind,
  id,
  remaining,
  limit,
  title,
}: {
  kind: ContactKind;
  id: string;
  remaining: number;
  limit: number;
  title: string;
}) {
  const [result, setResult] = useState<ContactAccess | null>(null);
  const [pending, start] = useTransition();

  if (result?.state === "visible") return <ContactDetails contact={result.contact} title={title} />;

  const reachedLimit = result?.state === "limit" || remaining <= 0;

  function onReveal() {
    start(async () => {
      const r = await revealContact(kind, id);
      if (r.state === "visible") setResult(r);
      else if (r.state === "limit") setResult(r);
      else toast.error("We couldn't load the contact details. Please refresh and try again.");
    });
  }

  return (
    <div className="rounded-3xl border border-stone-200 bg-paper p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-brand-700 shadow-sm" aria-hidden="true">
          <Phone size={18} />
        </span>
        <div>
          <p className="font-semibold text-ink">{reachedLimit ? "Daily limit reached" : "Contact details available"}</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">
            {reachedLimit
              ? `You can reveal ${limit} new businesses' contact details per day. Contacts you've already revealed stay visible. Try again tomorrow, or send an enquiry: businesses you've written to don't count.`
              : `Reveal the phone number and email. You can reveal ${limit} new businesses per day; ones you've revealed before stay visible.`}
          </p>
        </div>
      </div>
      {!reachedLimit && (
        <button
          type="button"
          onClick={onReveal}
          disabled={pending}
          className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-ink-soft disabled:opacity-70"
        >
          {pending ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
          Show contact details
          <span className="font-normal text-white/70">· {remaining} of {limit} left today</span>
        </button>
      )}
    </div>
  );
}
