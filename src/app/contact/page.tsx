import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/layout/site";
import { PublicHero } from "@/components/layout/page-parts";
import ContactForm from "./ContactForm";
import { getViewer } from "@/lib/viewer";

export const metadata = {
  title: "Contact",
  description: "Contact BizHub — reach our team for partnerships, support, or questions about hiring contractors and finding opportunities.",
};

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
            <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
              <span className="flex items-center gap-3 text-sm font-semibold text-ink">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-50 text-brand-700" aria-hidden="true">
                  <Phone size={18} />
                </span>
                Phone
              </span>
              <p className="mt-2 text-[14px] leading-relaxed">
                <a href="tel:+917046324416" className="font-medium text-brand-700 hover:underline">
                  +91 70463 24416
                </a>
              </p>
            </div>

            <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
              <span className="flex items-center gap-3 text-sm font-semibold text-ink">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-50 text-brand-700" aria-hidden="true">
                  <MapPin size={18} />
                </span>
                Location
              </span>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">BizHub · Surat, Gujarat, India</p>
            </div>

            <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="font-display text-lg font-semibold tracking-tight">What happens after you write in?</h2>
              <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[14px] leading-relaxed text-ink-soft">
                <li>We read every message and reply by email.</li>
                <li>For hiring needs, we’ll point you to contractors who serve your city.</li>
                <li>For contractors, we’ll help you set up or improve your profile.</li>
              </ol>
              <p className="mt-4 text-sm">
                Prefer browsing first?{" "}
                <Link href="/how-it-works" className="font-semibold text-brand-700 hover:underline">
                  See how BizHub works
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
