"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Multi-select rendered as toggle chips. Each chip is a real checkbox named
 * `name`, so the selection posts with the form (FormData.getAll(name)).
 */
export function ChipSelect({
  name,
  legend,
  options,
  defaultValue = [],
  required,
  hint,
  error,
}: {
  name: string;
  legend: string;
  options: readonly { value: string; label: string }[];
  defaultValue?: string[];
  required?: boolean;
  hint?: string;
  error?: string;
}) {
  const errorId = `${name}-error`;
  const hintId = `${name}-hint`;
  return (
    <fieldset aria-describedby={error ? errorId : hint ? hintId : undefined} aria-invalid={error ? true : undefined}>
      <legend className="text-sm font-semibold text-ink">
        {legend} {required && <span className="font-normal text-brand-600" aria-hidden="true">*</span>}
      </legend>
      {hint && !error && (
        <p id={hintId} className="mt-1 text-[13px] text-ink-mute">
          {hint}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "group inline-flex min-h-10 cursor-pointer select-none items-center gap-2 rounded-full border border-stone-200 bg-white px-4 text-sm font-medium text-ink-soft shadow-sm transition-colors",
              "hover:border-stone-300 hover:text-ink",
              "has-checked:border-ink has-checked:bg-ink has-checked:text-white",
              "has-focus-visible:ring-2 has-focus-visible:ring-brand-600 has-focus-visible:ring-offset-2",
            )}
          >
            <input type="checkbox" name={name} value={o.value} defaultChecked={defaultValue.includes(o.value)} className="peer sr-only" />
            <Check size={14} aria-hidden="true" className="hidden group-has-checked:block" />
            {o.label}
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} className="mt-2 text-[13px] font-medium text-red-700" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}
