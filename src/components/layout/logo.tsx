import Link from "next/link";
import Image from "next/image";

/** Brand mark: navy "b" with network nodes. `light` uses the white variant for dark backgrounds. */
export function LogoMark({ light = false, className = "h-9 w-auto" }: { light?: boolean; className?: string }) {
  return (
    <Image
      src={light ? "/logo-mark-light.svg" : "/logo-mark.svg"}
      alt=""
      aria-hidden="true"
      width={456}
      height={566}
      priority
      className={className}
    />
  );
}

export function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="WorkBridge home">
      <LogoMark light={light} />
      <span className="leading-none">
        <span className={`block font-display text-[21px] font-bold tracking-tight ${light ? "text-white" : "text-ink"}`}>
          WorkBridge
        </span>
        {!compact && (
          <span className={`mt-0.5 hidden text-[11px] font-medium tracking-wide sm:block ${light ? "text-stone-400" : "text-ink-mute"}`}>
            Businesses & Contractors Connect
          </span>
        )}
      </span>
    </Link>
  );
}
