import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/layout/site";
import { PageHeader } from "@/components/layout/page-parts";

export const metadata = {
  title: "Privacy Policy",
  description: "WorkBridge Privacy Policy — how we collect, use, and protect your information.",
};

const SECTIONS = [
  {
    id: "overview",
    title: "1. Overview",
    body: [
      "WorkBridge (“we”, “us”) is a B2B marketplace that connects companies (factories, warehouses, plants) with manpower and service contractors. This Privacy Policy explains what information we collect, how we use it, and your choices.",
      "WorkBridge is in pre-launch. We store your account and business details with our database provider (Supabase) to run the service. This policy will be reviewed before public launch and you will be asked to review any material changes.",
    ],
  },
  {
    id: "collect",
    title: "2. Information We Collect",
    body: [
      "Account & business information: business name, industry, GSTIN (if provided), locations served, services offered, worker capacity, and contact details you submit via enquiry forms or the login/phone flow.",
      "Contact & communications: name, email, phone number, and message content when you use /contact or send an enquiry to a company or contractor.",
      "Usage & device information: pages viewed, search queries, clicks, and approximate location (derived from IP) to improve discovery. In this demo, this is not actually tracked beyond standard Next.js analytics.",
      "We do not intentionally collect sensitive personal data or information about individual workers — contractor profiles describe business capacity, not named resumes.",
    ],
  },
  {
    id: "use",
    title: "3. How We Use Your Information",
    body: [
      "To operate the marketplace: show company and contractor profiles, match requirements with capable providers, and enable enquiries.",
      "To create your account: you sign in with Google, and we use your name, email address and profile photo from Google to identify you and link your business profile to your account.",
      "To communicate: respond to your messages, send service updates, and (if you opt in) share relevant opportunities or product news.",
      "To improve and secure the Platform: understand what’s being searched, fix bugs, prevent spam, and enforce our Terms.",
    ],
  },
  {
    id: "share",
    title: "4. How We Share Information",
    body: [
      "Between users as intended: when you send an enquiry, the recipient company or contractor receives your contact and enquiry details.",
      "Service providers: hosting, analytics and messaging vendors who help run the Platform under confidentiality obligations.",
      "Legal & safety: if required by law or to protect rights, safety, or integrity of users and the Platform.",
      "We do not sell your personal information. Team-added business listings show only business-level public information.",
    ],
  },
  {
    id: "cookies",
    title: "5. Cookies & Similar Technologies",
    body: [
      "We use essential cookies to keep you logged in and remember preferences, and analytics cookies to understand usage. You can control cookies via your browser settings; blocking essential cookies may break login or form submission.",
      "In this demo, only strictly necessary cookies for Next.js and form state are set.",
    ],
  },
  {
    id: "retention",
    title: "6. Data Retention",
    body: [
      "We keep account and enquiry data for as long as your account is active or as needed to provide the service and comply with law. You can request deletion of your account data via support@workbridge.example.",
      "Retention periods will be finalised before public launch. Until then, you can ask us to delete your account and business data at any time via the Contact page.",
    ],
  },
  {
    id: "rights",
    title: "7. Your Rights & Choices",
    body: [
      "Depending on your jurisdiction, you may have rights to access, correct, or delete your personal information, object to certain processing, or withdraw consent where processing is based on consent.",
      "To exercise rights, email support@workbridge.example from the email address you sign in with, and include your business name. We will verify ownership before acting.",
      "You can opt out of non-essential messages via the unsubscribe link in emails or by contacting us.",
    ],
  },
  {
    id: "security",
    title: "8. Security",
    body: [
      "We use reasonable administrative, technical and organizational measures to protect information. No system is 100% secure, so we cannot guarantee absolute security.",
      "Sign-in is handled by Google, and Row Level Security on the backend restricts who can edit business profiles.",
    ],
  },
  {
    id: "international",
    title: "9. International Transfers",
    body: [
      "WorkBridge is operated from India. If you access the Platform from outside India, your information may be processed in India where data protection laws may differ from your home jurisdiction.",
    ],
  },
  {
    id: "children",
    title: "10. Children’s Privacy",
    body: [
      "WorkBridge is for businesses, not consumers or children. You must be 18+ to create an account. We do not knowingly collect information from children.",
    ],
  },
  {
    id: "changes",
    title: "11. Changes to This Policy",
    body: [
      "We will update this policy as the Platform evolves (e.g., when real auth, payments or analytics are added). We will post the new version here and update the “Last updated” date. Material changes will be highlighted.",
    ],
  },
  {
    id: "contact",
    title: "12. Contact Us",
    body: [
      "For privacy questions or requests, email support@workbridge.example or use /contact. Postal (demo): WorkBridge Pvt. Ltd., Andheri East, Mumbai 400069, India.",
      "Grievance officer (for India IT Rules, when applicable): grievance@workbridge.example — response within 30 days.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <PageHeader
          eyebrow="Legal"
          title="Privacy Policy"
          description="How WorkBridge collects, uses, and protects your information — in plain language."
        />

        <div className="grid gap-6 lg:grid-cols-[280px_1fr] lg:items-start">
          <aside className="hidden lg:block">
            <div className="sticky top-28 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold text-ink">On this page</p>
              <nav className="mt-3 space-y-1.5" aria-label="Table of contents">
                {SECTIONS.map((s) => (
                  <a
                    key={s.id}
                    href={`#${s.id}`}
                    className="flex min-h-10 items-center rounded-xl px-3 text-sm font-medium text-ink-soft hover:bg-paper hover:text-ink"
                  >
                    {s.title}
                  </a>
                ))}
              </nav>
              <p className="mt-6 text-xs leading-relaxed text-ink-mute">
                Last updated: 17 September 2026 · Demo version.
              </p>
            </div>
          </aside>

          <article className="min-w-0">
            <div className="rounded-[28px] border border-stone-200 bg-white p-6 shadow-sm sm:p-10">
              <p className="text-sm font-medium text-ink-mute">
                Last updated: <time dateTime="2026-09-17">17 September 2026</time> ·{" "}
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                  Demo
                </span>
              </p>

              <div className="mt-8 space-y-10">
                {SECTIONS.map((s) => (
                  <section key={s.id} id={s.id} className="scroll-mt-28">
                    <h2 className="font-display text-xl font-semibold tracking-tight text-ink">{s.title}</h2>
                    <div className="mt-3 space-y-3">
                      {s.body.map((p, i) => (
                        <p key={i} className="text-[15px] leading-relaxed text-ink-soft">
                          {p}
                        </p>
                      ))}
                    </div>
                  </section>
                ))}
              </div>

              <hr className="my-10 border-stone-200" />

              <div className="flex flex-wrap gap-3">
                <Link href="/terms" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
                  Read Terms of Service →
                </Link>
                <span className="text-stone-300" aria-hidden="true">
                  ·
                </span>
                <Link href="/contact" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
                  Contact us →
                </Link>
              </div>
            </div>
            <p className="mt-4 text-center text-xs text-ink-mute lg:text-left">
              This is a template for a pre-launch demo. Have it reviewed by legal counsel before going live.
            </p>
          </article>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
