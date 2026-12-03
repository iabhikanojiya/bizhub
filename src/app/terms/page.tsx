import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/layout/site";
import { PageHeader } from "@/components/layout/page-parts";

export const metadata = {
  title: "Terms of Service",
  description: "The terms for using BizHub as a company or contractor.",
};

const OPERATOR = "BizHub";
const EMAIL = "kanojiyaabhishek29@gmail.com";
const UPDATED = { iso: "2026-12-04", label: "4 December 2026" };

const SECTIONS = [
  {
    id: "acceptance",
    title: "1. About these terms",
    body: [
      `BizHub is an online platform based in Surat, Gujarat, India (“BizHub”, the “Platform”, “we”, “us”). These Terms of Service (“Terms”) are an agreement between you and BizHub and apply whenever you use the Platform.`,
      "By signing in to or using BizHub, you agree to these Terms and to our Privacy Policy. If you use BizHub on behalf of a business, you confirm that you are authorised to accept these Terms for that business, and “you” includes that business. If you do not agree, please do not use BizHub.",
    ],
  },
  {
    id: "eligibility",
    title: "2. Who can use BizHub",
    body: [
      "You must be at least 18 years old and use BizHub for genuine business purposes, as a company looking for manpower or services or as a contractor supplying them.",
      "Companies and contractors sign in with Google. Each account manages one business listing. Keep your Google account secure: you are responsible for activity under your account. Tell us straight away at the email below if you think someone else has used it.",
      "The information you provide about yourself and your business must be accurate, and you must keep it up to date.",
    ],
  },
  {
    id: "role",
    title: "3. What BizHub does, and doesn't do",
    body: [
      "BizHub is a listing and introduction platform. It helps companies and contractors find each other, share requirements and exchange enquiries.",
      `${OPERATOR} is not a party to any agreement between companies and contractors. We do not employ, supply or supervise workers; we do not set rates or terms; and we do not guarantee that an enquiry will lead to work, or that a business will perform as promised. Each business is responsible for checking the other and for the agreements it makes.`,
      "As an intermediary under the Information Technology Act, 2000, we host content provided by users and act on it as described in these Terms and as required by law.",
    ],
  },
  {
    id: "listings",
    title: "4. Listings, photos and job posts",
    body: [
      "You are responsible for everything you post: listing details, photos, job posts (requirements), enquiries and replies. It must be true, lawful, and yours to share, including any photos you upload.",
      "Some listings are added by our team from publicly available business information. These are marked as team-listed. If a team-listed business is yours, contact us and we will help you take it over or remove it.",
      "Job posts must describe real requirements. Do not post requirements that involve unlawful work, unsafe conditions, child labour or forced labour.",
    ],
  },
  {
    id: "contacts",
    title: "5. Enquiries and contact details",
    body: [
      "Business contact details are shared with signed-in members who have completed their profile, for the purpose of discussing genuine business opportunities. You may reveal up to 20 new businesses' contact details per day; businesses you have already revealed or have an enquiry with don't count.",
      "You must not collect, copy, export or sell contact details or listings; use them to build marketing lists; or send spam or bulk unsolicited messages, calls or emails.",
      "Enquiries and replies are private between the two businesses (and visible to our team for support and safety). Be professional and respectful.",
    ],
  },
  {
    id: "verification",
    title: "6. Verification",
    body: [
      "A “Verified” badge means our team has checked basic details provided by the business, such as its GSTIN, at the time of review. It is not an endorsement, a guarantee of quality, or a confirmation of legal compliance. Always do your own checks before working with a business.",
      "We may refuse, remove or change a verification status at any time, for example if details change or turn out to be inaccurate.",
    ],
  },
  {
    id: "conduct",
    title: "7. Things you must not do",
    body: [
      "Do not: impersonate any person or business, or misrepresent your business, capacity or experience; post anything false, misleading, defamatory, obscene, discriminatory, or that infringes someone else's rights; use BizHub for anything illegal; or post content that threatens the unity, integrity or security of India or public order.",
      "Do not: try to access accounts or data that aren't yours, get around the daily contact limit or other protections, upload malware, overload the Platform, or use bots, scrapers or automated tools on BizHub.",
      "You must comply with all laws that apply to hiring or supplying workers, including labour laws (such as those on contract labour, wages, social security and workplace safety), tax laws, and any licences you need. These remain your responsibility, not ours.",
    ],
  },
  {
    id: "fees",
    title: "8. Fees",
    body: [
      "BizHub is currently free to use. If we introduce paid features, we will tell you the price and terms clearly before you are charged, and you can choose whether to use them.",
    ],
  },
  {
    id: "ip",
    title: "9. Content and intellectual property",
    body: [
      "You keep ownership of the content you post. You give us a non-exclusive, royalty-free licence to host, store, display, resize and format it on BizHub for as long as it is on the Platform, so that we can run the service.",
      `The BizHub name, logo, design, text and software belong to us or our licensors. You may not copy or reuse them without our written permission.`,
    ],
  },
  {
    id: "moderation",
    title: "10. Moderation, suspension and closing your account",
    body: [
      "We may review, edit for formatting, hide or remove content, and suspend or close accounts, if we reasonably believe they break these Terms or the law, put other users at risk, or if we are required to by a court or government authority. Where appropriate, we will tell you why.",
      `You can stop using BizHub at any time. To close your account and delete your data, email ${EMAIL} from the email address you sign in with. Sections of these Terms that by their nature should continue (such as content licences already used, disclaimers, liability and disputes) continue after your account is closed.`,
    ],
  },
  {
    id: "disclaimer",
    title: "11. Disclaimers",
    body: [
      "BizHub is provided “as is” and “as available”. We work to keep it accurate, available and secure, but we do not promise that it will always be uninterrupted or error-free, or that listings, job posts or other user content are accurate or complete.",
      "Any dealings between companies and contractors, including payments, deployment of workers and on-site safety, are solely between them.",
    ],
  },
  {
    id: "liability",
    title: "12. Limitation of liability",
    body: [
      `To the extent permitted by law, ${OPERATOR} is not liable for any indirect, incidental, special or consequential loss, or for loss of profit, business or data, arising from your use of BizHub or from any dealings between users.`,
      `To the extent permitted by law, ${OPERATOR}'s total liability to you for any claim relating to BizHub is limited to the greater of (a) the amount you paid us for BizHub in the 12 months before the claim, and (b) ₹1,000.`,
      "Nothing in these Terms limits liability that cannot be limited under applicable law.",
    ],
  },
  {
    id: "indemnity",
    title: "13. Indemnity",
    body: [
      `You agree to compensate ${OPERATOR} for losses, claims and reasonable costs (including legal fees) caused by your breach of these Terms, your content, or your dealings with other users.`,
    ],
  },
  {
    id: "law",
    title: "14. Governing law and disputes",
    body: [
      "These Terms are governed by the laws of India. Please contact us first: most concerns can be resolved quickly and informally.",
      "If a dispute cannot be resolved informally, the courts at Surat, Gujarat, India will have exclusive jurisdiction.",
    ],
  },
  {
    id: "grievance",
    title: "15. Grievances",
    body: [
      `If you have a complaint about content on BizHub, another user, or how we handle your data, email our Grievance Officer at ${EMAIL} with the subject “Grievance”. We will acknowledge it within 24 hours and aim to resolve it within 15 days.`,
    ],
  },
  {
    id: "changes",
    title: "16. Changes to these terms",
    body: [
      "We may update these Terms from time to time. We will post the new version on this page with a new “Last updated” date, and tell signed-in members about significant changes. If you keep using BizHub after the changes take effect, the updated Terms apply.",
    ],
  },
  {
    id: "contact",
    title: "17. Contact",
    body: [`${OPERATOR}, Surat, Gujarat, India. Email: ${EMAIL}`],
  },
];

/** Paragraph text with the contact email turned into a mailto link. */
function Para({ text }: { text: string }) {
  const parts = text.split(EMAIL);
  return (
    <p className="text-[15px] leading-relaxed text-ink-soft">
      {parts.map((part, i) => (
        <span key={i}>
          {part}
          {i < parts.length - 1 && (
            <a href={`mailto:${EMAIL}`} className="font-medium text-brand-700 underline-offset-2 hover:underline">
              {EMAIL}
            </a>
          )}
        </span>
      ))}
    </p>
  );
}

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <PageHeader
          eyebrow="Legal"
          title="Terms of Service"
          description="Please read these terms carefully. They apply to everyone who uses BizHub as a company or contractor."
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
                Last updated: {UPDATED.label}
              </p>
            </div>
          </aside>

          <article className="min-w-0">
            <div className="rounded-[28px] border border-stone-200 bg-white p-6 shadow-sm sm:p-10">
              <p className="text-sm font-medium text-ink-mute">
                Last updated: <time dateTime={UPDATED.iso}>{UPDATED.label}</time>
              </p>

              <div className="mt-8 space-y-10">
                {SECTIONS.map((s) => (
                  <section key={s.id} id={s.id} className="scroll-mt-28">
                    <h2 className="font-display text-xl font-semibold tracking-tight text-ink">{s.title}</h2>
                    <div className="mt-3 space-y-3">
                      {s.body.map((p, i) => (
                        <Para key={i} text={p} />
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

          </article>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
