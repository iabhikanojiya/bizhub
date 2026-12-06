export const CATEGORIES = [
  { id: "manpower-supply", label: "Manpower Supply", icon: "Users" },
  { id: "loading-unloading", label: "Loading & Unloading", icon: "Forklift" },
  { id: "packing", label: "Packing & Packaging", icon: "Package" },
  { id: "housekeeping", label: "Housekeeping & Facility", icon: "Sparkles" },
  { id: "security", label: "Security Services", icon: "ShieldCheck" },
  { id: "machine-operation", label: "Machine Operation", icon: "Cog" },
  { id: "logistics", label: "Logistics & Transport", icon: "Truck" },
  { id: "construction", label: "Construction Labour", icon: "HardHat" },
  { id: "electrical", label: "Electrical Work", icon: "Zap" },
  { id: "catering", label: "Canteen & Catering", icon: "UtensilsCrossed" },
] as const;

export const CATEGORY_MAP: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c.label]),
);

export const LOCATIONS = [
  "Mumbai",
  "Pune",
  "Ahmedabad",
  "Surat",
  "Vadodara",
  "Bharuch",
  "Ankleshwar",
  "Indore",
  "Jaipur",
  "Delhi NCR",
  "Bengaluru",
  "Chennai",
  "Hyderabad",
  "Coimbatore",
  "Ludhiana",
  "Kolkata",
] as const;

export const INDUSTRIES = [
  "Manufacturing",
  "Textiles",
  "Warehouse & Logistics",
  "Food Processing",
  "Pharmaceuticals",
  "Automotive",
  "Construction",
  "Hospitality",
  "Retail",
  "Healthcare",
] as const;

export const CONTRACT_DURATIONS = [
  "Less than 1 month",
  "1–3 months",
  "3–6 months",
  "6–12 months",
  "12+ months / Ongoing",
] as const;

export const SITE_NAME = "BizHub";
export const TAGLINE = "Where Businesses & Contractors Connect";
