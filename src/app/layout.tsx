import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "WorkBridge — Where Businesses & Contractors Connect",
    template: "%s · WorkBridge",
  },
  description:
    "WorkBridge connects manufacturing companies, warehouses and industrial businesses with trusted manpower and service contractors across India.",
  openGraph: {
    title: "WorkBridge — Where Businesses & Contractors Connect",
    description:
      "Find trusted contractors for your plant or warehouse — or discover companies looking for your services.",
    type: "website",
  },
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
