import { Mail, Phone, UserRound } from "lucide-react";
import type { ContactRow } from "@/lib/business";

function formatPhone(p: string) {
  const d = p.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  return d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : p;
}

/** The revealed contact (name, tap-to-call phone, mailto email). */
export function ContactDetails({ contact, title }: { contact: ContactRow; title: string }) {
  const { contact_name, phone, email } = contact;
  if (!contact_name && !phone && !email) {
    return (
      <div className="rounded-3xl border border-stone-200 bg-paper p-5 text-sm text-ink-soft">
        No direct contact has been added yet. Send an enquiry and the team will connect you.
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-moss-700/20 bg-moss-100/50 p-5">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-moss-800">{title}</p>
      <ul className="mt-3 space-y-2">
        {contact_name && (
          <li className="flex items-center gap-3 text-[15px] font-semibold text-ink">
            <UserRound size={18} aria-hidden="true" className="text-moss-800" /> {contact_name}
          </li>
        )}
        {phone && (
          <li>
            <a href={`tel:${phone}`} className="flex min-h-11 items-center gap-3 rounded-2xl bg-white px-4 text-[15px] font-semibold text-ink shadow-sm transition-colors hover:bg-paper">
              <Phone size={18} aria-hidden="true" className="text-brand-700" /> {formatPhone(phone)}
            </a>
          </li>
        )}
        {email && (
          <li>
            <a href={`mailto:${email}`} className="flex min-h-11 items-center gap-3 break-all rounded-2xl bg-white px-4 text-[15px] font-semibold text-ink shadow-sm transition-colors hover:bg-paper">
              <Mail size={18} aria-hidden="true" className="shrink-0 text-brand-700" /> {email}
            </a>
          </li>
        )}
      </ul>
    </div>
  );
}
