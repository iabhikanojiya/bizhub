import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "BizHub — Where Businesses & Contractors Connect",
    template: "%s · BizHub",
  },
  description:
    "BizHub connects manufacturing companies, warehouses and industrial businesses with trusted manpower and service contractors across India.",
  openGraph: {
    title: "BizHub — Where Businesses & Contractors Connect",
    description:
      "Find trusted contractors for your plant or warehouse — or discover companies looking for your services.",
    type: "website",
  },
  // "Add to Home Screen" opens full-screen like an app
  appleWebApp: { capable: true, title: "BizHub", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets the bottom nav and sheets pad around the iPhone home indicator (env(safe-area-inset-*))
  viewportFit: "cover",
  themeColor: "#f7f8fa",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-paper text-ink">
        {children}
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
