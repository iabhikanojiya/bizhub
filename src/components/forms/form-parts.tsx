import { CheckCircle2, Circle, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

export function FormSection({
  title,
  description,
  icon,
  privateNote,
  children,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  privateNote?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {icon && (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700" aria-hidden="true">
              {icon}
            </span>
          )}
          <div>
            <h2 className="font-display text-xl font-semibold tracking-tight text-ink">{title}</h2>
            {description && <p className="mt-1 text-sm leading-relaxed text-ink-mute">{description}</p>}
          </div>
        </div>
        {privateNote && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1.5 text-xs font-semibold text-ink-soft">
            <Lock size={13} aria-hidden="true" /> {privateNote}
          </span>
        )}
      </div>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export function FormAlert({ tone = "error", children }: { tone?: "error" | "success"; children: React.ReactNode }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-2xl border px-4 py-3 text-sm font-medium",
        tone === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-moss-700/20 bg-moss-100 text-moss-800",
      )}
    >
      {children}
    </div>
  );
}

/** Progress card listing required fields, used at the top of profile pages. */
export function CompletionCard({
  required,
  missing,
  title,
  unlocks,
}: {
  required: string[];
  missing: string[];
  title: string;
  unlocks: string;
}) {
  const done = required.length - missing.length;
  const pct = Math.round((done / required.length) * 100);
  const complete = missing.length === 0;
  return (
    <div
      className={cn(
        "rounded-3xl border p-5 sm:p-6",
        complete ? "border-moss-700/20 bg-moss-100/60" : "border-stone-200 bg-white shadow-sm",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-display text-lg font-semibold tracking-tight text-ink">{complete ? "Your profile is complete" : title}</p>
          <p className="mt-0.5 text-sm text-ink-soft">
            {complete ? `You can ${unlocks}.` : `Fill the ${missing.length} remaining required ${missing.length === 1 ? "field" : "fields"} to ${unlocks}.`}
          </p>
        </div>
        <span className="font-display text-2xl font-semibold text-ink">{pct}%</span>
      </div>
      <div
        className="mt-4 h-2 overflow-hidden rounded-full bg-stone-200"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Profile completion"
      >
        <div className={cn("h-full rounded-full transition-all", complete ? "bg-moss-800" : "bg-brand-600")} style={{ width: `${pct}%` }} />
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
        {required.map((r) => {
          const ok = !missing.includes(r);
          return (
            <li key={r} className={cn("inline-flex items-center gap-1.5 text-[13px]", ok ? "text-moss-800" : "text-ink-mute")}>
              {ok ? <CheckCircle2 size={15} aria-hidden="true" /> : <Circle size={15} aria-hidden="true" />}
              {r}
              <span className="sr-only">{ok ? "(done)" : "(missing)"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
