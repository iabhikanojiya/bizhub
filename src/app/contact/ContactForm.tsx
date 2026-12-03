"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormAlert } from "@/components/forms/form-parts";
import { sendContactMessage, type ContactState } from "./actions";

type Defaults = { name?: string; email?: string; role?: "company" | "contractor" | "other" };

export default function ContactForm({ defaults = {} }: { defaults?: Defaults }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContactMessage, {
    status: "idle",
    error: null,
    fieldErrors: {},
    attempt: 0,
  });
  const [dismissed, setDismissed] = useState(-1);
  const fe = state.fieldErrors;
  const v = { name: defaults.name ?? "", email: defaults.email ?? "", phone: "", role: defaults.role ?? "company", subject: "", message: "", ...state.values };

  if (state.status === "sent" && dismissed !== state.attempt) {
    return (
      <div className="rounded-[28px] border border-stone-200 bg-white p-8 text-center shadow-sm sm:p-12" role="status">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-moss-100 text-moss-800" aria-hidden="true">
          <CheckCircle2 size={30} />
        </span>
        <h2 className="mt-5 font-display text-2xl font-semibold tracking-tight text-ink">Message sent</h2>
        <p className="mx-auto mt-2 max-w-sm leading-relaxed text-ink-soft">
          Thanks for writing to WorkBridge. Our team will reply to the email you provided.
        </p>
        <Button variant="outline" className="mt-6" onClick={() => setDismissed(state.attempt)}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form key={state.attempt} action={action} className="space-y-5 rounded-[28px] border border-stone-200 bg-white p-6 shadow-sm sm:p-8" noValidate>
      {state.error && <FormAlert>{state.error}</FormAlert>}

      {/* Honeypot for bots — hidden from people and assistive tech */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input name="website" type="text" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" required error={fe.name}>
          <Input name="name" defaultValue={v.name} placeholder="e.g. Rajesh Kumar" autoComplete="name" />
        </Field>
        <Field label="Work email" required error={fe.email}>
          <Input name="email" type="email" defaultValue={v.email} placeholder="you@company.com" autoComplete="email" />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Phone" hint="10-digit mobile (optional)" error={fe.phone}>
          <Input name="phone" defaultValue={v.phone} inputMode="tel" placeholder="98765 43210" autoComplete="tel" />
        </Field>
        <Field label="I am a">
          <Select name="role" defaultValue={v.role}>
            <SelectTrigger aria-label="I am a">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="company">Company / Factory / Warehouse</SelectItem>
              <SelectItem value="contractor">Contractor / Service provider</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field label="Subject" required error={fe.subject}>
        <Input name="subject" defaultValue={v.subject} placeholder="How can we help?" />
      </Field>
      <Field label="Message" required error={fe.message} hint="Tell us about your requirement or question.">
        <Textarea name="message" defaultValue={v.message} placeholder="Describe your need — e.g. 20 packing helpers in Bhiwandi from next Monday…" rows={5} />
      </Field>
      <Button type="submit" variant="accent" size="lg" className="w-full sm:w-auto" disabled={pending} aria-busy={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
        {pending ? "Sending…" : "Send message"}
      </Button>
      <p className="text-[13px] leading-relaxed text-ink-mute">Your message goes straight to the WorkBridge team. We reply by email.</p>
    </form>
  );
}
