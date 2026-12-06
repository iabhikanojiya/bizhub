import { cn } from "@/lib/utils";

const SIZES = { sm: "h-8", md: "h-12", lg: "h-16" } as const;

/**
 * BizHub logo mark with its three network nodes pulsing in turn: used for every
 * loading state. Pure SVG + CSS (see globals.css), so it works in server and
 * client components and before any JavaScript loads.
 */
export function LogoLoader({
  size = "md",
  label = "Loading…",
  showLabel = false,
  className,
}: {
  size?: keyof typeof SIZES;
  label?: string;
  showLabel?: boolean;
  className?: string;
}) {
  return (
    <span role="status" aria-live="polite" className={cn("bh-loader inline-flex flex-col items-center gap-3", className)}>
      <svg viewBox="140 55 456 566" className={cn(SIZES[size], "w-auto")} aria-hidden="true" focusable="false">
        <defs>
          <mask id="bh-loader-cut" maskUnits="userSpaceOnUse" x="140" y="55" width="456" height="566">
            <rect x="140" y="55" width="456" height="566" fill="#fff" />
            <circle cx="365" cy="398" r="95" fill="#000" />
            <g stroke="#000" strokeWidth="54" strokeLinecap="round">
              <line x1="365" y1="398" x2="365" y2="207" />
              <line x1="365" y1="398" x2="212" y2="462" />
              <line x1="365" y1="398" x2="518" y2="462" />
            </g>
            <circle cx="365" cy="207" r="60" fill="#000" />
            <circle cx="212" cy="462" r="60" fill="#000" />
            <circle cx="518" cy="462" r="60" fill="#000" />
          </mask>
        </defs>
        <g className="bh-loader-mark" fill="#1B3A8C" mask="url(#bh-loader-cut)">
          <path d="M150 121a56 56 0 0 1 112 0V398H150Z" />
          <circle cx="365" cy="398" r="215" />
        </g>
        <g fill="#3D87E8">
          <circle className="bh-loader-node" cx="365" cy="207" r="46" />
          <circle className="bh-loader-node" cx="212" cy="462" r="46" />
          <circle className="bh-loader-node" cx="518" cy="462" r="46" />
        </g>
      </svg>
      {showLabel ? <span className="text-sm font-medium text-ink-mute">{label}</span> : <span className="sr-only">{label}</span>}
    </span>
  );
}

/**
 * Page loading screen.
 * - fullScreen: whole viewport (public pages, before any layout is shown).
 * - default: centred in the visible area under the dashboard header, so the logo
 *   sits in the middle of the screen rather than just below the top bar.
 * Fades in after a short delay so quick screen switches don't flash.
 */
export function LoadingBlock({ label = "Loading…", fullScreen = false }: { label?: string; fullScreen?: boolean }) {
  return (
    <div
      className={cn(
        "bh-loader-appear flex w-full items-center justify-center",
        fullScreen
          ? "min-h-dvh bg-paper"
          : // viewport minus header + page padding (+ bottom nav below lg)
            "min-h-[calc(100dvh-14rem)] lg:min-h-[calc(100dvh-10rem)]",
      )}
    >
      <LogoLoader size={fullScreen ? "lg" : "md"} label={label} showLabel={!fullScreen} />
    </div>
  );
}
