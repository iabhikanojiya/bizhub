"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, LayoutDashboard, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "./logo";
import { UserMenu, Avatar } from "./user-menu";
import { NotificationBell } from "./notification-bell";
import type { Viewer } from "./viewer-types";
import { cn } from "@/lib/utils";

type NavLink = { href: string; label: string };

/** Navigation is tailored to who is signed in — each side only sees pages that matter to them. */
function linksFor(viewer: Viewer | null): NavLink[] {
  if (viewer?.role === "company") {
    return [
      { href: "/contractors", label: "Find Contractors" },
      { href: "/company/requirements/new", label: "Post Requirement" },
      { href: "/how-it-works", label: "How It Works" },
    ];
  }
  if (viewer?.role === "contractor") {
    return [
      { href: "/requirements", label: "Opportunities" },
      { href: "/companies", label: "Find Companies" },
      { href: "/how-it-works", label: "How It Works" },
    ];
  }
  return [
    { href: "/contractors", label: "Find Contractors" },
    { href: "/companies", label: "Find Companies" },
    { href: "/requirements", label: "Opportunities" },
    { href: "/how-it-works", label: "How It Works" },
  ];
}

export function SiteHeaderView({ viewer = null }: { viewer?: Viewer | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const links = linksFor(viewer);
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <>
      <header className="sticky top-3 z-40 mx-auto flex min-h-[56px] w-[calc(100%-32px)] max-w-7xl items-center justify-between gap-3 rounded-[16px] border border-stone-200/60 bg-white px-3 py-2.5 shadow-[0_2px_16px_rgba(0,0,0,0.06)] sm:top-4 sm:mt-3 sm:min-h-[68px] sm:w-[calc(100%-48px)] sm:rounded-[20px] sm:px-4 sm:py-3 lg:px-5">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={cn(
                "rounded-full px-3.5 py-2 text-[14px] font-medium leading-none transition-colors duration-150 xl:px-4 xl:text-[15px]",
                isActive(l.href) ? "font-semibold text-brand-600" : "text-ink-soft hover:text-brand-600",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {viewer ? (
            <>
              <Button variant="accent" className="h-11 px-5 text-[14px] font-semibold" asChild>
                <Link href={viewer.dashboardHref}>
                  <LayoutDashboard /> {viewer.role ? "Go to dashboard" : "Finish setup"}
                </Link>
              </Button>
              <NotificationBell viewer={viewer} />
              <UserMenu viewer={viewer} />
            </>
          ) : (
            <>
              <Button variant="ghost" className="h-11 px-5 text-[14px] font-medium" asChild>
                <Link href="/login">Log in</Link>
              </Button>
              <Button variant="accent" className="h-11 px-6 text-[14px] font-semibold" asChild>
                <Link href="/login">
                  Get Started <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          {viewer ? (
            <>
              <NotificationBell viewer={viewer} />
              <UserMenu viewer={viewer} compact />
            </>
          ) : (
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">Log in</Link>
            </Button>
          )}
          <button
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-cream"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </header>

      {open && (
        <div className="sticky top-[76px] z-30 mx-auto mt-2 w-[calc(100%-32px)] max-w-7xl sm:top-[88px] sm:mt-3 sm:w-[calc(100%-48px)]">
          <nav className="rounded-[20px] border border-stone-200 bg-white p-4 shadow-[0_12px_32px_rgba(0,0,0,0.10)] sm:rounded-[24px] sm:p-5 lg:hidden" aria-label="Mobile">
            {viewer && (
              <div className="mb-3 flex items-center gap-3 rounded-2xl bg-paper p-3">
                <Avatar viewer={viewer} size={40} />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{viewer.name}</p>
                  {viewer.email && <p className="truncate text-xs text-ink-mute">{viewer.email}</p>}
                </div>
              </div>
            )}
            <div className="flex flex-col">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-[44px] items-center rounded-xl px-3 py-3 text-[15px] font-medium text-ink hover:bg-cream hover:text-brand-600"
                >
                  {l.label}
                </Link>
              ))}
              <div className="mt-3 border-t border-stone-100 pt-4">
                {viewer ? (
                  <Button variant="accent" className="h-11 w-full font-semibold" asChild>
                    <Link href={viewer.dashboardHref} onClick={() => setOpen(false)}>
                      <LayoutDashboard /> {viewer.role ? "Go to dashboard" : "Finish setup"}
                    </Link>
                  </Button>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <Button variant="ghost" className="h-11" asChild>
                      <Link href="/login" onClick={() => setOpen(false)}>
                        Log in
                      </Link>
                    </Button>
                    <Button variant="accent" className="h-11 font-semibold" asChild>
                      <Link href="/login" onClick={() => setOpen(false)}>
                        Get Started
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
