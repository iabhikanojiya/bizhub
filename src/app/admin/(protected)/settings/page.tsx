import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  Building2,
  CreditCard,
  Eye,
  FileText,
  ImageIcon,
  Inbox,
  KeyRound,
  Mail,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/layout/page-parts";

export const metadata = { title: "Settings" };

type Item = {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  badge?: string;
  link?: { href: string; label: string };
};

const BUSINESS = [
  { label: "Business name", value: "BizHub" },
  { label: "Location", value: "Surat, Gujarat, India" },
  { label: "Phone (shown on Contact page)", value: "+91 70463 24416", href: "tel:+917046324416" },
  { label: "Email (privacy, account & grievance requests)", value: "kanojiyaabhishek29@gmail.com", href: "mailto:kanojiyaabhishek29@gmail.com" },
];

const GROUPS: { title: string; description: string; items: Item[] }[] = [
  {
    title: "Accounts & access",
    description: "Who can sign in and what each account can do.",
    items: [
      {
        icon: UserRound,
        title: "Companies & contractors",
        desc: "Sign in with Google only. Each account manages one business listing and can edit only its own profile, job posts, photos and enquiries. Members must be 18 or over and complete their profile before they can post requirements, send enquiries or see contact details.",
        badge: "Google sign-in",
      },
      {
        icon: KeyRound,
        title: "Your admin account",
        desc: "There is one admin account, which signs in with email and password at /admin/login. Use a strong password: at least 12 characters with upper and lower case letters, numbers and symbols. If you forget it, use “Forgot password” on the admin login page.",
        badge: "1 admin",
      },
    ],
  },
  {
    title: "Listings & verification",
    description: "Business profiles, photos and the Verified badge.",
    items: [
      {
        icon: Building2,
        title: "Business listings",
        desc: "Businesses create their own listing when they sign up. You can also add, edit or delete companies and contractors; listings you add are shown as team-listed.",
        link: { href: "/admin/companies", label: "Manage companies" },
      },
      {
        icon: ImageIcon,
        title: "Cover photos",
        desc: "Businesses can upload one cover photo (JPG, PNG or WebP, up to 5 MB; large photos are resized automatically). Without one, contractors show a photo for their main service and companies show a stock photo.",
        badge: "Optional",
      },
      {
        icon: BadgeCheck,
        title: "Verification",
        desc: "A business with a complete profile can request verification, optionally with its GSTIN. You approve or decline each request, and the business is notified either way. Verified means you checked basic details; it is not a guarantee of the business.",
        link: { href: "/admin/verification", label: "Review requests" },
      },
    ],
  },
  {
    title: "Enquiries & messages",
    description: "How businesses talk to each other, and to you.",
    items: [
      {
        icon: Inbox,
        title: "Enquiries",
        desc: "Businesses send enquiries to each other and reply in a private conversation. Statuses go New → Contacted (set automatically on the first reply) → In progress → Closed, and closed conversations become read-only. You can read any conversation but not reply.",
        link: { href: "/admin/enquiries", label: "View enquiries" },
      },
      {
        icon: Bell,
        title: "Notifications",
        desc: "Members get in-app notifications (the bell, with an unread count) for new enquiries, replies, status changes and verification decisions. Email and SMS alerts are not set up yet.",
        badge: "In-app only",
      },
      {
        icon: Mail,
        title: "Contact page messages",
        desc: "Messages from the Contact page arrive in Messages. You are not alerted when one arrives, so check Messages regularly. Reply opens your email app addressed to the sender.",
        link: { href: "/admin/messages", label: "Open messages" },
      },
    ],
  },
  {
    title: "Privacy & safety",
    description: "Protections that run automatically.",
    items: [
      {
        icon: Eye,
        title: "Contact details",
        desc: "Phone numbers and emails are private. Signed-in members with a complete profile can reveal up to 20 new businesses per 24 hours; contacts they already revealed, and businesses they have an enquiry with, don't count. Watch for accounts that keep hitting the limit.",
        link: { href: "/admin/contact-views", label: "Contact views" },
      },
      {
        icon: ShieldCheck,
        title: "Spam limits",
        desc: "The Contact form accepts at most 5 messages per email per hour and 30 messages across the whole site per 10 minutes, and silently drops automated submissions.",
        badge: "Automatic",
      },
      {
        icon: Trash2,
        title: "Data and deletion requests",
        desc: "The Privacy Policy promises to act on deletion requests within 30 days, and to acknowledge complaints within 24 hours and resolve them within 15 days. To remove a business, delete its listing under Companies or Contractors; removing the sign-in account itself needs your developer.",
        badge: "30 days",
      },
    ],
  },
  {
    title: "Not offered",
    description: "Out of scope for BizHub today.",
    items: [
      {
        icon: CreditCard,
        title: "Payments & contracts",
        desc: "BizHub is free. There is no billing, invoicing, payroll or contract management; businesses agree terms and payments directly with each other.",
        badge: "Free",
      },
    ],
  },
];

function SettingCard({ item }: { item: Item }) {
  const Icon = item.icon;
  return (
    <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex items-center gap-2.5 font-semibold text-ink">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700" aria-hidden="true">
            <Icon className="h-[18px] w-[18px]" />
          </span>
          {item.title}
        </span>
        {item.badge && <Badge variant="default">{item.badge}</Badge>}
      </div>
      <p className="mt-3 text-[14px] leading-relaxed text-ink-soft">{item.desc}</p>
      {item.link && (
        <Link href={item.link.href} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
          {item.link.label} <ArrowRight size={14} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <div className="max-w-4xl space-y-10">
      <PageHeader eyebrow="Admin" title="Settings" description="How BizHub is set up today, and where to manage each part." />

      <section aria-labelledby="business-heading">
        <h2 id="business-heading" className="font-display text-xl font-semibold tracking-tight text-ink">
          Business details
        </h2>
        <p className="mt-1 text-sm text-ink-mute">Shown on the Contact, Privacy and Terms pages. Ask your developer to change them.</p>
        <dl className="mt-4 grid gap-px overflow-hidden rounded-3xl border border-stone-200 bg-stone-200 sm:grid-cols-2">
          {BUSINESS.map((b) => (
            <div key={b.label} className="bg-white p-5">
              <dt className="text-xs font-bold uppercase tracking-wider text-ink-mute">{b.label}</dt>
              <dd className="mt-1 break-all text-[15px] font-semibold text-ink">
                {b.href ? (
                  <a href={b.href} className="text-brand-700 hover:underline">
                    {b.value}
                  </a>
                ) : (
                  b.value
                )}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold">
          <Link href="/privacy" className="inline-flex items-center gap-1 text-brand-700 hover:underline">
            <FileText size={15} aria-hidden="true" /> Privacy Policy
          </Link>
          <Link href="/terms" className="inline-flex items-center gap-1 text-brand-700 hover:underline">
            <FileText size={15} aria-hidden="true" /> Terms of Service
          </Link>
          <Link href="/contact" className="inline-flex items-center gap-1 text-brand-700 hover:underline">
            <FileText size={15} aria-hidden="true" /> Contact page
          </Link>
        </div>
      </section>

      {GROUPS.map((g) => (
        <section key={g.title} aria-label={g.title}>
          <h2 className="font-display text-xl font-semibold tracking-tight text-ink">{g.title}</h2>
          <p className="mt-1 text-sm text-ink-mute">{g.description}</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {g.items.map((item) => (
              <SettingCard key={item.title} item={item} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
