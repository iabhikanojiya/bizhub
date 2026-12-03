import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/layout/site";
import { PageHeader } from "@/components/layout/page-parts";

export const metadata = {
  title: "Terms of Service",
  description: "WorkBridge Terms of Service — rules for using our B2B marketplace for companies and contractors.",
};

const SECTIONS = [
  {
    id: "acceptance",
    title: "1. Acceptance of Terms",
    body: [
      "By accessing or using WorkBridge (the “Platform”), you agree to be bound by these Terms of Service (“Terms”). If you do not agree, do not use the Platform.",
      "We may update these Terms from time to time. Continued use after changes constitutes acceptance of the revised Terms. The “Last updated” date at the bottom reflects the latest version.",
    ],
  },
  {
    id: "eligibility",
    title: "2. Eligibility & Accounts",
    body: [
      "You must be 18 years or older and authorized to act on behalf of a business to create an account. One business should maintain one account; do not share your login outside your organization.",
      "You are responsible for all activity under your account and for keeping the Google account you sign in with secure. Notify us promptly at support@workbridge.example if you suspect unauthorized use.",
    ],
  },
  {
    id: "listings",
    title: "3. Listings, Requirements & Enquiries",
    body: [
      "Companies may post manpower and service requirements. Contractors may list services, worker capacity, locations and experience. All listings must be accurate and lawful.",
      "WorkBridge is a discovery and introduction platform. We do not employ contractors, set rates, or guarantee engagement outcomes. Rates, compliance and deployment terms are negotiated directly between companies and contractors.",
      "Enquiries are direct business introductions, not bids or auctions. Spamming, misleading claims, or bulk unsolicited outreach is prohibited.",
    ],
  },
  {
    id: "verification",
    title: "4. Verification, Trust Signals & Moderation",
    body: [
      "Profiles may show Verified status, and whether they are maintained by the business or listed by our team. “Verified” means our team reviewed basic business details (e.g., GST, references) where available. Verification is a trust signal, not an endorsement or guarantee.",
      "We may moderate, hide, or remove listings or requirements that are inaccurate, incomplete, or violate these Terms or applicable law.",
      "Team-added profiles are marked as Team-listed.",
    ],
  },
  {
    id: "conduct",
    title: "5. Acceptable Use",
    body: [
      "You agree not to: (a) misrepresent your business or capacity; (b) post false, illegal or harmful content; (c) scrape, copy or reverse-engineer the Platform at scale; (d) attempt to bypass access controls; (e) harass other users or send spam.",
      "You must comply with all applicable labour, tax, and industry regulations when hiring or supplying workers. WorkBridge is not responsible for on-site compliance, payroll, or statutory obligations.",
    ],
  },
  {
    id: "fees",
    title: "6. Fees & Payments (Demo)",
    body: [
      "WorkBridge currently charges no payments, subscriptions or commissions. Any future fees will be disclosed clearly before you incur them.",
    ],
  },
  {
    id: "ip",
    title: "7. Intellectual Property",
    body: [
      "The Platform, including its design, copy and code, is owned by WorkBridge. Your business content remains yours, but you grant WorkBridge a non-exclusive license to host and display it on the Platform for the purpose of operating the service.",
    ],
  },
  {
    id: "disclaimer",
    title: "8. Disclaimers & Limitation of Liability",
    body: [
      "The Platform is provided “as is” without warranties. We do not warrant uninterrupted availability or that listings are error-free.",
      "To the maximum extent permitted by law, WorkBridge will not be liable for indirect, incidental, or consequential damages arising from your use of the Platform or any engagement between users.",
      "Our total liability for any claim will not exceed the amount you paid to WorkBridge in the 3 months preceding the claim (currently zero for this demo).",
    ],
  },
  {
    id: "termination",
    title: "9. Suspension & Termination",
    body: [
      "We may suspend or terminate accounts that violate these Terms or harm the network. You may close your account at any time by contacting support@workbridge.example.",
      "Upon termination, your right to use the Platform ends. Sections that should survive (e.g., IP, disclaimers, liability) will survive.",
    ],
  },
  {
    id: "law",
    title: "10. Governing Law & Disputes",
    body: [
      "These Terms are governed by the laws of India. Courts in Mumbai, Maharashtra will have jurisdiction. We encourage you to contact us first to resolve any concern informally.",
    ],
  },
  {
    id: "contact",
    title: "11. Contact",
    body: [
      "Questions about these Terms? Email support@workbridge.example or visit /contact. Registered office (demo): Andheri East, Mumbai 400069.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <PageHeader
          eyebrow="Legal"
          title="Terms of Service"
          description="Please read these terms carefully — they govern your use of WorkBridge as a company or contractor."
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
                Last updated: 17 September 2026 · Demo version — will be revised before production launch.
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
                <Link
                  href="/privacy"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
                >
                  Read Privacy Policy →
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
