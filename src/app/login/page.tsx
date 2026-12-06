"use client";

import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { ArrowLeft, BadgeCheck, Building2, Handshake, Loader2, MapPin, ShieldCheck, Users } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { createClient } from "@/lib/supabase/client";
import { LOCATIONS } from "@/lib/constants";

const ROLE_PANEL = {
  company: {
    label: "Company",
    tagline: "Post requirements & hire",
    icon: Building2,
    eyebrow: "For Companies",
    heading: "Hire trusted contractors in days, not weeks.",
    sub: "Post manpower & service requirements, browse verified contractors by city and capacity, and manage every enquiry in one dashboard.",
    image: { src: "/images/block-office.jpg", alt: "Modern business facility exterior" },
  },
  contractor: {
    label: "Contractor",
    tagline: "Find work & get enquiries",
    icon: Users,
    eyebrow: "For Contractors",
    heading: "Turn your capacity into steady contracts.",
    sub: "Showcase your services and workforce, discover live requirements from factories & warehouses, and get direct enquiries.",
    image: { src: "/images/cat-manpower.jpg", alt: "Industrial worker at work" },
  },
} as const;

type Role = keyof typeof ROLE_PANEL;
const ROLES: Role[] = ["company", "contractor"];

const HIGHLIGHTS = [
  { icon: MapPin, text: `${LOCATIONS.length} cities` },
  { icon: Handshake, text: "No bidding" },
  { icon: BadgeCheck, text: "Verified profiles" },
];

const ERROR_MESSAGES: Record<string, string> = {
  oauth_cancelled: "Google sign-in was cancelled. You can try again whenever you're ready.",
  oauth_failed: "We couldn't complete Google sign-in. Please try again.",
  profile_missing: "Your account isn't fully set up. Please sign in again, or contact support if this keeps happening.",
};

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-paper" />}>
      <LoginContent />
    </Suspense>
  );
}

/** Stacked role images that cross-fade; both stay mounted so switching never flashes. */
function RoleImages({ role, sizes, priority }: { role: Role; sizes: string; priority?: boolean }) {
  return (
    <>
      {ROLES.map((r) => (
        <Image
          key={r}
          src={ROLE_PANEL[r].image.src}
          alt={r === role ? ROLE_PANEL[r].image.alt : ""}
          aria-hidden={r !== role}
          fill
          sizes={sizes}
          priority={priority && r === "company"}
          className={`object-cover transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none ${
            r === role ? "scale-100 opacity-100" : "scale-105 opacity-0"
          }`}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/10" aria-hidden="true" />
    </>
  );
}

const noopSubscribe = () => () => {};
function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) || null : null;
}

function LoginContent() {
  const params = useSearchParams();
  const errorCode = params.get("error");
  // Existing account that picked the other account type
  const mismatch = errorCode === "role_mismatch";
  const existingParam = params.get("existing");
  const existing = existingParam === "company" || existingParam === "contractor" || existingParam === "admin" ? existingParam : null;
  const [role, setRole] = useState<Role>(mismatch && (existing === "company" || existing === "contractor") ? existing : "company");
  const [redirecting, setRedirecting] = useState(false);
  const panel = ROLE_PANEL[role];
  const errorMessage = errorCode && !mismatch ? ERROR_MESSAGES[errorCode] ?? ERROR_MESSAGES.oauth_failed : null;

  // The callback leaves the affected email in a short-lived cookie (kept out of the URL; expires in 5 min)
  const noticeEmail = useSyncExternalStore(
    noopSubscribe,
    () => (mismatch ? readCookie("wb_notice_email") : null),
    () => null,
  );

  // A session without a usable profile is cleared so the next sign-in starts clean
  useEffect(() => {
    if (errorCode === "profile_missing") {
      createClient().auth.signOut();
    }
  }, [errorCode]);

  async function signInWithGoogle(asRole: Role = role) {
    setRedirecting(true);
    const role = asRole;
    // Remember the chosen account type for onboarding (a hint only — never assigns a role)
    document.cookie = `wb_role=${role}; path=/; max-age=1800; samesite=lax`;
    const callback = new URL("/auth/callback", window.location.origin);
    // Hint only: preselects the account type on onboarding, never assigns a role
    callback.searchParams.set("role", role);
    const next = params.get("next");
    if (next) callback.searchParams.set("next", next);

    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      // Always show Google's account chooser so people can switch to a different Google account
      options: { redirectTo: callback.toString(), queryParams: { prompt: "select_account" } },
    });
    if (error) {
      setRedirecting(false);
      toast.error("We couldn't start Google sign-in. Please try again.");
    }
  }

  return (
    <div className="min-h-dvh bg-paper lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-3 lg:p-3">
      {/* Visual panel (desktop) */}
      <aside className="relative hidden overflow-hidden rounded-3xl bg-ink lg:flex lg:min-h-[calc(100dvh-24px)] lg:flex-col lg:justify-between lg:p-10 xl:p-12">
        <RoleImages role={role} sizes="52vw" priority />

        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[13px] font-semibold text-white backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            Live requirements from plants & warehouses
          </span>
        </div>

        <div className="relative max-w-xl" aria-live="polite">
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-brand-200">{panel.eyebrow}</p>
          <h1 className="mt-3 font-display text-5xl font-semibold leading-[1.04] tracking-tight text-white text-balance xl:text-6xl">
            {panel.heading}
          </h1>
          <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-white/80">{panel.sub}</p>

          <ul className="mt-8 flex flex-wrap gap-2.5">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li
                key={text}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur-md"
              >
                <Icon size={16} aria-hidden="true" className="text-brand-200" />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Form side */}
      <main className="relative flex min-h-dvh flex-col overflow-hidden lg:min-h-0">
        {/* Soft dot grid + brand glow */}
        <div
          className="pointer-events-none absolute inset-0 [background-image:radial-gradient(#d4d8de_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]"
          aria-hidden="true"
        />
        <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-brand-500/15 blur-3xl" aria-hidden="true" />

        <header className="relative flex items-center justify-between px-5 pt-5 sm:px-8 sm:pt-6">
          <Logo compact />
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-ink-soft transition-colors hover:bg-white hover:text-ink"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Home
          </Link>
        </header>

        <div className="relative flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
          <div className="w-full max-w-[440px]">
            {/* Visual banner (mobile/tablet) */}
            <div className="relative mb-8 h-44 overflow-hidden rounded-2xl bg-ink sm:h-52 lg:hidden">
              <RoleImages role={role} sizes="(min-width: 640px) 440px, 100vw" priority />
              <div className="absolute inset-x-0 bottom-0 p-4" aria-live="polite">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-200">{panel.eyebrow}</p>
                <p className="mt-1 font-display text-lg font-semibold leading-snug text-white text-balance">{panel.heading}</p>
              </div>
            </div>

            <h2 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[34px]">Welcome to BizHub</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-mute">
              Sign in with Google. New here? Pick your account type and we&apos;ll set up your workspace in under a minute.
            </p>

            {mismatch && existing && (
              <div className="mt-6 rounded-2xl border border-amber-300/70 bg-amber-50 p-4 text-sm text-amber-950" role="alert">
                <p className="font-semibold">This email is already registered with BizHub</p>
                <p className="mt-1 leading-relaxed">
                  {noticeEmail ? <span className="font-semibold break-all">{noticeEmail}</span> : "This Google account"} is already registered as{" "}
                  {existing === "admin" ? "an " : "a "}
                  <span className="font-semibold">{existing === "company" ? "Company" : existing === "contractor" ? "Contractor" : "Admin"}</span>
                  {existing === "admin" ? " account." : " account. One email can only have one account type."}
                </p>
                {existing === "admin" ? (
                  <Link href="/admin/login" className="mt-3 inline-flex min-h-10 items-center rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-soft">
                    Go to admin login
                  </Link>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => signInWithGoogle(existing)}
                      disabled={redirecting}
                      className="inline-flex min-h-10 cursor-pointer items-center rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60"
                    >
                      Continue as {existing === "company" ? "Company" : "Contractor"}
                    </button>
                    <span className="self-center text-[13px] text-amber-900">
                      or use a different Google account to register as a {params.get("chosen") === "company" ? "Company" : "Contractor"}.
                    </span>
                  </div>
                )}
              </div>
            )}

            {errorMessage && (
              <div className="mt-6 flex gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700" role="alert">
                {errorMessage}
              </div>
            )}

            {/* Role segmented control */}
            <fieldset className="mt-8">
              <legend className="mb-2.5 text-sm font-semibold text-ink">I am a</legend>
              <div className="relative grid grid-cols-2 rounded-2xl border border-stone-200 bg-white/80 p-1.5 shadow-sm backdrop-blur">
                <span
                  className={`absolute inset-y-1.5 left-1.5 w-[calc(50%-6px)] rounded-xl bg-ink shadow-md transition-transform duration-300 ease-out motion-reduce:transition-none ${
                    role === "contractor" ? "translate-x-full" : "translate-x-0"
                  }`}
                  aria-hidden="true"
                />
                {ROLES.map((r) => {
                  const { label, tagline, icon: Icon } = ROLE_PANEL[r];
                  const active = role === r;
                  return (
                    <label
                      key={r}
                      className={`relative z-10 flex min-h-[64px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-center transition-colors duration-300 has-focus-visible:ring-2 has-focus-visible:ring-brand-600 has-focus-visible:ring-offset-2 ${
                        active ? "text-white" : "text-ink-soft hover:text-ink"
                      }`}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={r}
                        checked={active}
                        onChange={() => setRole(r)}
                        className="sr-only"
                      />
                      <span className="flex items-center gap-2 text-[15px] font-semibold">
                        <Icon size={17} aria-hidden="true" />
                        {label}
                      </span>
                      <span className={`text-xs ${active ? "text-white/70" : "text-ink-mute"}`}>{tagline}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <button
              type="button"
              onClick={() => signInWithGoogle()}
              disabled={redirecting}
              aria-busy={redirecting}
              className="group mt-6 inline-flex h-14 w-full cursor-pointer items-center justify-center gap-3 rounded-2xl border border-stone-300 bg-white text-base font-semibold text-ink shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-400 hover:shadow-md active:translate-y-0 disabled:cursor-wait disabled:opacity-70 disabled:hover:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              {redirecting ? <Loader2 size={20} className="animate-spin" aria-hidden="true" /> : <GoogleIcon />}
              {redirecting ? "Redirecting to Google…" : "Continue with Google"}
            </button>

            <p className="mt-4 text-center text-[13px] leading-relaxed text-ink-mute">
              Already have an account? Choose the account type you signed up with.
            </p>

            <div className="mt-8 flex items-center gap-3 rounded-2xl border border-stone-200 bg-white/70 p-4 backdrop-blur">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-moss-100 text-moss-800">
                <ShieldCheck size={20} aria-hidden="true" />
              </span>
              <p className="text-[13px] leading-snug text-ink-soft">
                <span className="font-semibold text-ink">Secure sign-in.</span> We never see your Google password, and phone numbers stay masked on public profiles.
              </p>
            </div>
          </div>
        </div>

        <footer className="relative flex flex-wrap items-center justify-center gap-x-5 gap-y-1 px-5 pb-6 text-[13px] text-ink-mute">
          <Link href="/how-it-works" className="py-2 font-semibold text-brand-700 hover:underline">
            How it works
          </Link>
          <Link href="/terms" className="py-2 hover:text-ink">
            Terms
          </Link>
          <Link href="/privacy" className="py-2 hover:text-ink">
            Privacy
          </Link>
        </footer>
      </main>
    </div>
  );
}
