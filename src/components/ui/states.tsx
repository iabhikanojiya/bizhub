import { SearchX, Inbox, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "./button";
import { LogoLoader } from "@/components/ui/logo-loader";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-stone-300 bg-white/70 px-6 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
        {icon ?? <Inbox className="h-6 w-6" />}
      </div>
      <h3 className="mt-4 font-display text-xl font-semibold tracking-tight text-ink">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-mute">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function NoResults({ onClear }: { onClear?: () => void }) {
  return (
    <EmptyState
      icon={<SearchX className="h-6 w-6" />}
      title="No matches for those filters"
      description="Try a broader search, a different city, or clear the filters to see everything."
      action={onClear ? <Button variant="outline" size="sm" onClick={onClear}>Clear all filters</Button> : undefined}
    />
  );
}

export function ErrorState({ message = "Something went wrong.", onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-red-200 bg-red-50 px-6 py-14 text-center">
      <AlertTriangle className="h-8 w-8 text-red-700" />
      <h3 className="mt-3 font-display text-xl font-semibold text-red-950">Couldn&apos;t load this section</h3>
      <p className="mt-1 text-sm text-red-800">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

/** Loader inside a section: a card the size of the content it's waiting for, logo centred. */
export function LoadingState({ label = "Loading…", className }: { label?: string; className?: string }) {
  return (
    <div
      className={cn(
        "bh-loader-appear flex min-h-[280px] items-center justify-center rounded-3xl border border-stone-200 bg-white px-6 py-14 sm:min-h-[360px]",
        className,
      )}
    >
      <LogoLoader label={label} showLabel />
    </div>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-2xl border border-moss-700/20 bg-moss-100 px-4 py-3 text-sm font-medium text-moss-800" role="status">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {message}
    </div>
  );
}
