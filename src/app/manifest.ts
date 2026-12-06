import type { MetadataRoute } from "next";

/** Installable web app: "Add to Home Screen" launches BizHub full-screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BizHub — Businesses & Contractors Connect",
    short_name: "BizHub",
    description: "Connect manufacturing companies and warehouses with trusted manpower and service contractors.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f8fa",
    theme_color: "#f7f8fa",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
