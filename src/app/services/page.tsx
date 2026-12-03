import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/layout/site";
import { PublicHero } from "@/components/layout/page-parts";
import { CATEGORIES } from "@/lib/constants";
import { CATEGORY_IMAGES } from "@/lib/images";

export const metadata = {
  title: "All Services",
  description: "Browse every WorkBridge service category — from manpower and housekeeping to electrical, logistics and facility management.",
};

const BLURBS: Record<string, string> = {
  "manpower-supply": "Factory staffing, warehouse workers and production manpower across shifts.",
  "loading-unloading": "Loading, unloading and material handling gangs for plants and warehouses.",
  packing: "Packing, packaging and dispatch helpers for food, FMCG and engineering units.",
  housekeeping: "Commercial and industrial housekeeping, cleaning and sanitation.",
  security: "Security guards and industrial security for plants, warehouses and sites.",
  "machine-operation": "Machine operators, helpers and facility technicians.",
  logistics: "Employee transport, goods movement and last-mile logistics support.",
  construction: "Construction labour, shuttering and civil helper gangs.",
  electrical: "Electrical contractors, maintenance and industrial wiring.",
  catering: "Canteen, catering and pantry operations for factories and offices.",
};

export default function ServicesPage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main>
        <PublicHero
          eyebrow="Services"
          title="Every service your site runs on"
          description="Open a category to find contractors who actually do this work, or browse live requirements for it."
          image={{ src: "/images/site-construction.jpg", alt: "Construction site with tower cranes" }}
        />
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((cat) => {
            const img = CATEGORY_IMAGES[cat.id];
            return (
              <Link
                key={cat.id}
                href={`/contractors?category=${cat.id}`}
                className="group relative flex h-[280px] overflow-hidden rounded-[28px] bg-ink text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
              >
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-[1.04]"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent transition-colors group-hover:from-black/85"
                />
                <span className="absolute inset-x-0 bottom-0 p-6">
                  <span className="block text-xl font-semibold leading-snug tracking-tight">{cat.label}</span>
                  <span className="mt-1.5 block text-sm leading-relaxed text-white/80">
                    {BLURBS[cat.id] ?? "Skilled contractors for this service."}
                  </span>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-white">
                    Explore <ArrowRight size={15} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
                  </span>
                </span>
              </Link>
            );
          })}
        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href="/contractors" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-600 px-6 text-sm font-semibold text-white hover:bg-brand-700">
            Find contractors <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link href="/requirements" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-stone-200 bg-white px-6 text-sm shadow-sm font-semibold text-ink hover:border-brand-600 hover:text-brand-700">
            Browse opportunities <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
