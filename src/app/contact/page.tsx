import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/layout/site";
import { PublicHero } from "@/components/layout/page-parts";
import ContactForm from "./ContactForm";
import { getViewer } from "@/lib/viewer";

export const metadata = {
  title: "Contact",
  description: "Contact WorkBridge — reach our team for partnerships, support, or questions about hiring contractors and finding opportunities.",
};

const CONTACTS = [
  {
    icon: Mail,
    title: "Email",
    lines: ["support@workbridge.example", "For partnerships: partners@workbridge.example"],
    href: "mailto:support@workbridge.example",
  },
  {
    icon: Phone,
    title: "Phone",
    lines: ["+91 98765 43210 (Mon–Sat, 10am–6pm IST)", "Demo number — no real call center yet"],
  },
  {
    icon: MapPin,
    title: "Registered office (demo)",
    lines: ["WorkBridge Pvt. Ltd.", "Andheri East, Mumbai, Maharashtra 400069, India"],
  },
  {
    icon: Clock,
    title: "Hours",
    lines: ["Mon–Sat: 10:00 – 18:00 IST", "Sun: closed · Response within 24h"],
  },
];

export default async function ContactPage() {
  const viewer = await getViewer();
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main>
        <PublicHero
          eyebrow="Contact"
          title="We'd love to hear from you"
          description="Whether you're a factory looking for contractors or a contractor looking for work — send us a message and our team will get back to you."
          image={{ src: "/images/deal-meeting.jpg", alt: "HR manager talking with a contractor" }}
          size="sm"
        />
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-5 lg:items-start">
          <div className="lg:col-span-3">
            <ContactForm
              defaults={{
                name: viewer?.name,
                email: viewer?.email ?? undefined,
                role: viewer?.role === "company" || viewer?.role === "contractor" ? viewer.role : undefined,
              }}
            />
          </div>

          <div className="space-y-4 lg:col-span-2">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              {CONTACTS.map((c) => (
                <div key={c.title} className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
                  <span className="flex items-center gap-3 text-sm font-semibold text-ink">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-50 text-brand-700" aria-hidden="true">
                      <c.icon size={18} />
                    </span>
                    {c.title}
                  </span>
                  <div className="mt-2 space-y-1">
                    {c.lines.map((l) => (
                      <p key={l} className="text-[14px] leading-relaxed text-ink-soft">
                        {c.href ? (
                          <a href={c.href} className="font-medium text-brand-700 hover:underline">
                            {l}
                          </a>
                        ) : (
                          l
                        )}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-display text-lg font-semibold tracking-tight">What happens after you write in?</h2>
              <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[14px] leading-relaxed text-ink-soft">
                <li>We read every message and route it to the right team.</li>
                <li>For hiring needs, we’ll suggest verified contractors in your city.</li>
                <li>For contractors, we’ll help you set up or improve your profile.</li>
              </ol>
              <p className="mt-4 text-sm">
                Prefer browsing first?{" "}
                <Link href="/how-it-works" className="font-semibold text-brand-700 hover:underline">
                  See how WorkBridge works
                </Link>{" "}
                or{" "}
                <Link href="/contractors" className="font-semibold text-brand-700 hover:underline">
                  find contractors
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
