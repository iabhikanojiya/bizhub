import Link from "next/link";
import { SiteHeader, SiteFooter } from "@/components/layout/site";
import { PageHeader } from "@/components/layout/page-parts";

export const metadata = {
  title: "Privacy Policy",
  description: "How BizHub collects, uses and protects your personal data.",
};

const OPERATOR = "BizHub";
const EMAIL = "kanojiyaabhishek29@gmail.com";
const UPDATED = { iso: "2026-12-04", label: "4 December 2026" };

const SECTIONS = [
  {
    id: "overview",
    title: "1. Who we are",
    body: [
      `BizHub is an online platform that helps companies (factories, warehouses, plants and other businesses) find manpower and service contractors, and helps contractors find work. BizHub is based in Surat, Gujarat, India (“BizHub”, “we”, “us”).`,
      "This Privacy Policy explains what personal data we collect when you use BizHub, why we collect it, who can see it, how long we keep it and the choices you have. It is written to meet the Digital Personal Data Protection Act, 2023 and the Information Technology Act, 2000 and the rules made under them. For that law, we are the “Data Fiduciary” for the personal data described here.",
      "BizHub is for businesses. It is meant for people aged 18 or over who use it on behalf of a business.",
    ],
  },
  {
    id: "collect",
    title: "2. What we collect",
    body: [
      "Sign-in details: companies and contractors sign in with Google. Google shares your name, email address and profile photo with us; we never see your Google password.",
      "Business profile: the details you or our team add to a company or contractor listing, such as business name, city, industry, services, cities served, worker capacity, years of experience, industries served, description, website, address, employee count, GSTIN, and photos you upload for your listing.",
      "Business contact details: the contact person's name, phone number and email for your business.",
      "Activity on BizHub: job posts (requirements), enquiries and replies you send or receive, the status of enquiries, in-app notifications, verification requests, and a record of which business contact details you have revealed and when (used for the daily limit described below).",
      "Messages to us: if you use the Contact page, we receive your name, email, optional phone number, account type, subject and message.",
      "Technical information: like most websites, our hosting providers keep short-lived server logs, such as IP address, browser type, the pages requested and the time, to run the service and keep it secure. We do not use advertising or analytics trackers.",
    ],
  },
  {
    id: "use",
    title: "3. How we use it",
    body: [
      "To create and secure your account, and to link it to your business listing.",
      "To show business listings and job posts, and to help companies and contractors find each other.",
      "To deliver enquiries and replies between businesses, and to notify you about new enquiries, replies, status changes and verification decisions.",
      "To review verification requests (for example, checking a GSTIN) and to show a “Verified” badge where appropriate.",
      "To protect members from misuse: for example, contact details can only be revealed by signed-in members with a complete profile, up to 20 new businesses per day, and we review unusual activity.",
      "To answer messages sent through the Contact page, provide support, and meet our legal obligations.",
      "We process this data because you give it to us to use BizHub (consent), and where needed to comply with law. We do not sell your personal data, and we do not use it for advertising.",
    ],
  },
  {
    id: "visible",
    title: "4. Who can see your information",
    body: [
      "Anyone visiting BizHub can see public listing details: business name, city, industry, services, cities served, capacity, experience, description, photos, website and verification status, and, if you add them, address and GSTIN.",
      "Business contact details (contact person, phone and email) are not public. They are shown only to signed-in members who have completed their own profile, one business at a time, within the daily limit, and to businesses you already have an enquiry with.",
      "Enquiries and replies are visible only to the two businesses involved and to our team.",
      "Our team can see account and listing information to run, moderate and support the platform.",
    ],
  },
  {
    id: "share",
    title: "5. Service providers and sharing",
    body: [
      "We use trusted service providers to run BizHub: cloud database, file storage and sign-in services, website hosting, and Google for sign-in. They process data only on our instructions and to provide their services.",
      "We may disclose information if required by law, court order or a government authority, or to protect the rights, safety and security of our users and the platform.",
      "If BizHub is reorganised, merged or sold, personal data may be transferred to the new operator, who must continue to protect it in line with this policy.",
    ],
  },
  {
    id: "international",
    title: "6. Where your data is stored",
    body: [
      "Our database and file storage are hosted on cloud servers in Japan, and the website is served from cloud infrastructure that may process requests in other countries. By using BizHub, your data is transferred to and processed in these locations, subject to the protections described in this policy and as permitted under Indian law.",
    ],
  },
  {
    id: "cookies",
    title: "7. Cookies",
    body: [
      "We use only essential cookies: to keep you signed in, to remember the account type you chose on the login page (for up to 30 minutes), and to show a short notice if you sign in with the wrong account type (for up to 5 minutes).",
      "We do not use advertising or tracking cookies. If you block cookies in your browser, you will not be able to sign in.",
    ],
  },
  {
    id: "retention",
    title: "8. How long we keep data",
    body: [
      "We keep your account, listing, enquiries and related records while your account is active.",
      "If you ask us to delete your account, we delete or anonymise your personal data within 30 days, except where we must keep some of it longer to comply with law, resolve disputes or prevent misuse.",
      "Messages sent through the Contact page are kept for as long as needed to handle them and for up to 12 months afterwards. Hosting providers' server logs are kept for a short period set by those providers.",
    ],
  },
  {
    id: "rights",
    title: "9. Your rights",
    body: [
      "You can: access a summary of your personal data; correct or update it (most details can be edited from your profile page); ask us to delete it; withdraw your consent (which means closing your account); nominate someone to exercise your rights if you die or are unable to; and raise a grievance with us.",
      `To make a request, email ${EMAIL} from the email address you sign in with, and mention your business name. We may ask you to confirm your identity before acting.`,
      "If you are not satisfied with our response, you may complain to the Data Protection Board of India.",
    ],
  },
  {
    id: "security",
    title: "10. Security",
    body: [
      "We use reasonable security safeguards: encrypted connections (HTTPS), sign-in through Google, access rules that let each business edit only its own information, private storage for contact details, and limits on how many contacts can be revealed.",
      "No online service is completely secure. If a personal data breach affects you, we will inform you and the authorities as required by law.",
    ],
  },
  {
    id: "children",
    title: "11. Children",
    body: [
      "BizHub is not intended for anyone under 18. We do not knowingly collect personal data from children. If you believe a child has given us personal data, contact us and we will delete it.",
    ],
  },
  {
    id: "changes",
    title: "12. Changes to this policy",
    body: [
      "We may update this policy as BizHub changes. We will post the new version on this page and update the “Last updated” date. For significant changes, we will also notify signed-in members on BizHub.",
    ],
  },
  {
    id: "contact",
    title: "13. Contact and grievances",
    body: [
      `${OPERATOR}, Surat, Gujarat, India. Email: ${EMAIL}`,
      `Grievance Officer: for privacy concerns or complaints, email ${EMAIL} with the subject “Grievance”. We will acknowledge your complaint within 24 hours and aim to resolve it within 15 days.`,
    ],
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

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <PageHeader
          eyebrow="Legal"
          title="Privacy Policy"
          description="What personal data BizHub collects, why, who can see it, and your rights, in plain language."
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
          </article>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
