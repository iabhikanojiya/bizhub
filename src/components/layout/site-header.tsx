"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ChevronRight, LayoutDashboard, Menu, X } from "lucide-react";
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

const MORE_LINKS: NavLink[] = [
  { href: "/about", label: "About BizHub" },
  { href: "/contact", label: "Contact us" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
];

export function SiteHeaderView({ viewer = null }: { viewer?: Viewer | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const links = linksFor(viewer);
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  // Close when the page changes (e.g. browser back while the menu is open)
  if (open && pathname !== openedAt) setOpen(false);

  function openMenu() {
    setOpenedAt(pathname);
    setOpen(true);
  }
  function closeMenu() {
    setOpen(false);
    menuButton.current?.focus();
  }

  // While open: lock page scroll, focus the close button, close on Escape
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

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
            ref={menuButton}
            className="flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-cream"
            onClick={openMenu}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            <Menu size={22} aria-hidden="true" />
          </button>
        </div>
      </header>

      {open && (
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="bh-menu fixed inset-0 z-50 flex flex-col bg-white lg:hidden"
        >
          {/* Top bar mirrors the header so the close button sits where the menu button was */}
          <div className="flex min-h-[56px] items-center justify-between gap-3 border-b border-stone-100 px-5 py-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] sm:min-h-[68px] sm:px-7">
            <span onClick={() => setOpen(false)}>
              <Logo />
            </span>
            <button
              ref={closeButton}
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-cream"
              onClick={closeMenu}
              aria-label="Close menu"
            >
              <X size={24} aria-hidden="true" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-5 py-6 sm:px-7" aria-label="Mobile">
            {viewer && (
              <div className="mb-6 flex items-center gap-3 rounded-2xl bg-paper p-4">
                <Avatar viewer={viewer} size={44} />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{viewer.name}</p>
                  {viewer.email && <p className="truncate text-sm text-ink-mute">{viewer.email}</p>}
                </div>
              </div>
            )}

            <ul className="space-y-1">
              {links.map((l) => {
                const active = isActive(l.href);
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-[56px] items-center justify-between rounded-2xl px-4 font-display text-[22px] font-semibold tracking-tight transition-colors",
                        active ? "bg-brand-50 text-brand-700" : "text-ink hover:bg-cream",
                      )}
                    >
                      {l.label}
                      <ChevronRight size={20} aria-hidden="true" className={active ? "text-brand-600" : "text-ink-mute"} />
                    </Link>
                  </li>
                );
              })}
            </ul>

            <p className="mt-8 px-4 text-xs font-bold uppercase tracking-[0.12em] text-ink-mute">More</p>
            <ul className="mt-2">
              {MORE_LINKS.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(l.href) ? "page" : undefined}
                    className={cn(
                      "flex min-h-[48px] items-center rounded-xl px-4 text-[16px] font-medium transition-colors",
                      isActive(l.href) ? "text-brand-700" : "text-ink-soft hover:bg-cream hover:text-ink",
                    )}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="border-t border-stone-100 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:px-7">
            {viewer ? (
              <Button variant="accent" className="h-12 w-full text-[15px] font-semibold" asChild>
                <Link href={viewer.dashboardHref} onClick={() => setOpen(false)}>
                  <LayoutDashboard /> {viewer.role ? "Go to dashboard" : "Finish setup"}
                </Link>
              </Button>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" className="h-12 text-[15px]" asChild>
                  <Link href="/login" onClick={() => setOpen(false)}>
                    Log in
                  </Link>
                </Button>
                <Button variant="accent" className="h-12 text-[15px] font-semibold" asChild>
                  <Link href="/login" onClick={() => setOpen(false)}>
                    Get Started <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
