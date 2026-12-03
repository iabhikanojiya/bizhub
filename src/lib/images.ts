/**
 * Central image catalogue. Every photo is a local royalty-free file in
 * `public/images/` (see SOURCES.md). Components reference these paths so
 * swapping art direction later touches one file.
 */

export const IMAGES = {
  hero: { src: "/images/deal-meeting.jpg", alt: "HR manager talking with a contractor about workforce requirements" },
  cta: { src: "/images/deal-meeting.jpg", alt: "HR manager and contractor shaking hands after closing a workforce deal" },
  login: { src: "/images/crew-warehouse.jpg", alt: "Warehouse crew loading cartons" },
} as const;

export const CATEGORY_IMAGES: Record<string, { src: string; alt: string }> = {
  "manpower-supply": { src: "/images/cat-manpower.jpg", alt: "Industrial worker on a factory floor" },
  "loading-unloading": { src: "/images/crew-warehouse.jpg", alt: "Workers loading goods in a warehouse" },
  packing: { src: "/images/cat-warehouse.jpg", alt: "Stocked warehouse aisle" },
  housekeeping: { src: "/images/crew-housekeeping.jpg", alt: "Housekeeping professional at work" },
  security: { src: "/images/block-office.jpg", alt: "Commercial facility exterior" },
  "machine-operation": { src: "/images/pro-engineer.jpg", alt: "Engineer monitoring machines on a plant floor" },
  logistics: { src: "/images/fleet-trucks.jpg", alt: "Goods trucks on a highway" },
  construction: { src: "/images/site-construction.jpg", alt: "Construction site with tower cranes" },
  electrical: { src: "/images/trade-electrical.jpg", alt: "Electrician working on a panel" },
  catering: { src: "/images/deal-meeting.jpg", alt: "Canteen service discussion" },
};

/** Deterministic photo per business id (no fake logos / no AI faces). */
const BUSINESS_POOL = [
  { src: "/images/crew-warehouse.jpg", alt: "Warehouse operations" },
  { src: "/images/pro-engineer.jpg", alt: "Plant engineering" },
  { src: "/images/cat-warehouse.jpg", alt: "Warehouse aisle" },
  { src: "/images/mill-textile.jpg", alt: "Textile mill" },
  { src: "/images/yard-containers.jpg", alt: "Container yard" },
  { src: "/images/site-construction.jpg", alt: "Construction site" },
  { src: "/images/fleet-trucks.jpg", alt: "Transport fleet" },
  { src: "/images/block-office.jpg", alt: "Business facility" },
];

export function businessImage(id: string): { src: string; alt: string } {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return BUSINESS_POOL[hash % BUSINESS_POOL.length];
}

export type BannerKind = "company" | "contractor";

/** Storage buckets for uploaded banners (paths are "<business id>/<file>"). */
export const BANNER_BUCKETS: Record<BannerKind, string> = {
  company: "company-banners",
  contractor: "contractor-banners",
};

/** Public URL of an uploaded banner, from the storage path saved in cover_image_url. */
export function bannerUrl(path: string | null | undefined, kind: BannerKind = "company"): string | undefined {
  if (!path) return undefined;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return undefined;
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${BANNER_BUCKETS[kind]}/${path}`;
}

/** Default contractor photo: the photo for their main service, else a stock photo. */
export function contractorImage(services: string[], id: string): { src: string; alt: string } {
  const first = services.find((s) => CATEGORY_IMAGES[s]);
  return first ? CATEGORY_IMAGES[first] : businessImage(id);
}
