"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Eye,
  ClipboardList,
  FileText,
  Inbox,
  LayoutDashboard,
  Link2,
  Mail,
  MapPin,
  MoreHorizontal,
  PlusCircle,
  Settings,
  ShieldCheck,
  Tags,
  User,
  Users,
} from "lucide-react";
import { Logo } from "./logo";
import { BottomSheet, SheetClose, sheetItemClass } from "@/components/ui/bottom-sheet";
import type { NavItem, NavIconName } from "./nav-config";
import { cn } from "@/lib/utils";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { UserMenu } from "./user-menu";
import { NotificationBell } from "./notification-bell";
import type { Viewer } from "./viewer-types";

const iconMap: Record<NavIconName, React.ComponentType<{ size?: number; className?: string; "aria-hidden"?: boolean | "true" | "false" }>> = {
  LayoutDashboard,
  Users,
  FileText,
  PlusCircle,
  Inbox,
  User,
  Building2,
  Briefcase,
  ShieldCheck,
  Tags,
  MapPin,
  Settings,
  ClipboardList,
  Mail,
  Eye,
  Link2,
};

export type VerificationBadge = { status: "verified" | "pending" | "unverified"; href: string };

export type ProfileStatus = {
  complete: boolean;
  missing: string[];
  href: string;
  /** What completing the profile unlocks, e.g. "post requirements". */
  unlocks: string;
};

/** Workspace shell: floating top bar, rounded sidebar on desktop, floating bottom nav on mobile. */
export function DashboardShell({
  title,
  subtitle,
  sidebar,
  bottomNav,
  moreNav,
  portalLabel,
  accountName,
  viewer,
  profileStatus,
  verification,
  children,
}: {
  title?: string;
  subtitle?: string;
  sidebar: NavItem[];
  bottomNav?: NavItem[];
  /** Extra mobile destinations, shown in a "More" sheet as the last bottom-nav tab. */
  moreNav?: NavItem[];
  portalLabel: string;
  /** @deprecated kept for older callers */
  accent?: string;
  accountName?: string | null;
  viewer?: Viewer | null;
  profileStatus?: ProfileStatus;
  verification?: VerificationBadge;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  // Highlight only the most specific nav item that matches the current path
  const allHrefs = [...sidebar, ...(bottomNav ?? []), ...(moreNav ?? [])].map((i) => i.href);
  const matches = (href: string) =>
    href === "/company" || href === "/contractor" || href === "/admin"
      ? pathname === href
      : pathname === href || pathname.startsWith(href + "/");
  const best = allHrefs.filter(matches).sort((a, b) => b.length - a.length)[0];
  const isActive = (href: string) => href === best;
  const moreActive = !!moreNav?.some((i) => isActive(i.href));
  // Pages that already explain what's missing don't need the banner too
  const selfExplaining = profileStatus ? pathname.startsWith(profileStatus.href) || pathname.endsWith("/requirements/new") : false;
  const showBanner = profileStatus && !profileStatus.complete && !selfExplaining;

  return (
    <div className="min-h-dvh bg-paper">
      <header className="sticky top-3 z-40 mx-auto flex h-16 w-[calc(100%-24px)] max-w-[1400px] items-center justify-between gap-3 rounded-2xl border border-stone-200/70 bg-white/85 px-4 shadow-[0_2px_16px_rgba(0,0,0,0.05)] backdrop-blur-xl sm:w-[calc(100%-32px)] sm:px-5">
        <Logo compact />
        <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">
          <span className="hidden max-w-[220px] truncate text-sm font-medium text-ink-soft md:block">{accountName}</span>
          {/* Role pill only where there's room; on phones the bottom nav and account menu show the role */}
          <span className="hidden shrink-0 whitespace-nowrap rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 sm:inline-flex">
            {portalLabel}
          </span>
          {viewer ? (
            <>
              <NotificationBell viewer={viewer} />
              <UserMenu viewer={viewer} compact />
            </>
          ) : (
            <span className="hidden lg:block">
              <LogoutButton variant="pill" />
            </span>
          )}
        </div>
      </header>

      <div className="mx-auto flex max-w-[1400px] gap-6 px-3 pb-32 pt-6 sm:px-4 lg:gap-8 lg:px-6 lg:pb-12">
        <aside className="hidden w-[264px] shrink-0 lg:block">
          <div className="sticky top-24 space-y-3">
            <nav className="rounded-3xl border border-stone-200 bg-white p-3 shadow-sm" aria-label="Workspace">
              {sidebar.map((item) => {
                const Icon = iconMap[item.icon];
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-2xl px-3.5 text-[15px] font-medium transition-colors",
                      active ? "bg-ink text-white shadow-sm" : "text-ink-soft hover:bg-paper hover:text-ink",
                    )}
                  >
                    <Icon size={18} aria-hidden="true" className={active ? "text-white" : "text-ink-mute"} />
                    {item.label}
                  </Link>
                );
              })}
              <div className="mt-3 space-y-1 border-t border-stone-100 pt-3">
                <Link
                  href="/"
                  className="flex min-h-11 items-center gap-3 rounded-2xl px-3.5 text-[15px] text-ink-mute transition-colors hover:bg-paper hover:text-ink"
                >
                  <ArrowLeft size={18} aria-hidden="true" /> Back to site
                </Link>
                <LogoutButton />
              </div>
            </nav>

            {verification && (
              <Link
                href={verification.href}
                className={cn(
                  "block rounded-3xl border p-4 transition-colors",
                  verification.status === "verified"
                    ? "border-moss-700/20 bg-moss-100/70 hover:bg-moss-100"
                    : verification.status === "pending"
                      ? "border-brand-200 bg-brand-50/70 hover:bg-brand-50"
                      : "border-amber-300/60 bg-amber-50 hover:bg-amber-100/70",
                )}
              >
                <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                  {verification.status === "verified" ? (
                    <CheckCircle2 size={18} className="text-moss-800" aria-hidden="true" />
                  ) : (
                    <AlertCircle size={18} className={verification.status === "pending" ? "text-brand-700" : "text-amber-700"} aria-hidden="true" />
                  )}
                  {verification.status === "verified" ? "Verified business" : verification.status === "pending" ? "Verification under review" : "Not verified yet"}
                </span>
                <span className="mt-1 block text-[13px] leading-relaxed text-ink-soft">
                  {verification.status === "verified"
                    ? "Your profile shows the Verified badge."
                    : verification.status === "pending"
                      ? "Our team is checking your business details."
                      : "Request verification to earn the Verified badge."}
                </span>
              </Link>
            )}

            {!verification && profileStatus && (
              <Link
                href={profileStatus.href}
                className={cn(
                  "block rounded-3xl border p-4 transition-colors",
                  profileStatus.complete
                    ? "border-moss-700/20 bg-moss-100/70 hover:bg-moss-100"
                    : "border-amber-300/60 bg-amber-50 hover:bg-amber-100/70",
                )}
              >
                <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                  {profileStatus.complete ? (
                    <CheckCircle2 size={18} className="text-moss-800" aria-hidden="true" />
                  ) : (
                    <AlertCircle size={18} className="text-amber-700" aria-hidden="true" />
                  )}
                  {profileStatus.complete ? "Profile complete" : "Profile incomplete"}
                </span>
                <span className="mt-1 block text-[13px] leading-relaxed text-ink-soft">
                  {profileStatus.complete
                    ? "Your contact details are visible to signed-in members with complete profiles."
                    : `${profileStatus.missing.length} required ${profileStatus.missing.length === 1 ? "field" : "fields"} left to ${profileStatus.unlocks}.`}
                </span>
              </Link>
            )}
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          {showBanner && (
            <div className="mb-6 flex flex-col gap-4 rounded-3xl border border-amber-300/60 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-800" aria-hidden="true">
                  <AlertCircle size={20} />
                </span>
                <div>
                  <p className="font-semibold text-ink">Complete your profile to {profileStatus.unlocks}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">Missing: {profileStatus.missing.join(", ")}</p>
                </div>
              </div>
              <Link
                href={profileStatus.href}
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white transition-colors hover:bg-ink-soft"
              >
                Complete profile <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          )}
          {title && (
            <div className="mb-6">
              <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">{title}</h1>
              {subtitle && <p className="mt-1.5 text-[15px] text-ink-soft">{subtitle}</p>}
            </div>
          )}
          {children}
        </main>
      </div>

      {bottomNav && (
        <nav
          className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 select-none rounded-3xl border border-stone-200 bg-white/90 shadow-[0_12px_40px_-12px_rgba(22,25,29,0.3)] backdrop-blur-xl lg:hidden"
          aria-label="Workspace"
        >
          <div className="grid grid-cols-5">
            {bottomNav.map((item) => {
              const active = isActive(item.href);
              const isPost = item.label === "+ Post";
              const Icon = iconMap[item.icon];
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-[64px] min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[11px] font-semibold leading-tight tracking-tight transition-transform active:scale-90 sm:text-xs",
                    active ? "text-brand-700" : "text-ink-mute",
                  )}
                >
                  {isPost ? (
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-[0_6px_16px_-4px_rgba(0,110,250,0.6)]"
                      aria-hidden="true"
                    >
                      <Icon size={20} />
                    </span>
                  ) : (
                    // App-style pill behind the active tab's icon
                    <span
                      className={cn(
                        "flex h-8 w-14 max-w-full shrink-0 items-center justify-center rounded-full transition-colors",
                        active ? "bg-brand-50" : "bg-transparent",
                      )}
                      aria-hidden="true"
                    >
                      <Icon size={21} />
                    </span>
                  )}
                  {isPost ? (
                    <span className="sr-only">Post requirement</span>
                  ) : (
                    <span className="block w-full truncate text-center">{item.label}</span>
                  )}
                </Link>
              );
            })}
            {moreNav && (
              <BottomSheet
                open={moreOpen}
                onOpenChange={setMoreOpen}
                title="More"
                showTitle
                trigger={
                  <button
                    type="button"
                    aria-label="More pages"
                    className={cn(
                      "flex min-h-[64px] min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[11px] font-semibold leading-tight tracking-tight transition-transform active:scale-90 sm:text-xs",
                      moreActive ? "text-brand-700" : "text-ink-mute",
                    )}
                  >
                    <span
                      className={cn("flex h-8 w-14 max-w-full shrink-0 items-center justify-center rounded-full transition-colors", moreActive ? "bg-brand-50" : "bg-transparent")}
                      aria-hidden="true"
                    >
                      <MoreHorizontal size={21} />
                    </span>
                    <span className="block w-full truncate text-center">More</span>
                  </button>
                }
              >
                <nav className="space-y-0.5" aria-label="More pages">
                  {moreNav.map((item) => {
                    const Icon = iconMap[item.icon];
                    const active = isActive(item.href);
                    return (
                      <SheetClose asChild key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          className={cn(sheetItemClass, active && "bg-brand-50 text-brand-700")}
                        >
                          <Icon size={20} aria-hidden="true" className={active ? "text-brand-700" : "text-ink-mute"} />
                          {item.label}
                        </Link>
                      </SheetClose>
                    );
                  })}
                </nav>
              </BottomSheet>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
