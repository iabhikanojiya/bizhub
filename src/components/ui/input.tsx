import * as React from "react";
import { cn } from "@/lib/utils";

const fieldRing =
  "transition-shadow focus-visible:outline-none focus-visible:border-brand-500 focus-visible:ring-4 focus-visible:ring-brand-500/15 aria-[invalid=true]:border-red-400 aria-[invalid=true]:ring-red-500/10";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = "text", ...props }, ref) => (
    <input
      type={type}
      ref={ref}
      className={cn(
        "flex h-12 w-full rounded-xl border border-stone-200 bg-white px-4 py-2 text-[15px] text-ink shadow-sm placeholder:text-ink-mute/70 disabled:cursor-not-allowed disabled:opacity-50",
        fieldRing,
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "flex min-h-[120px] w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-[15px] leading-relaxed shadow-sm placeholder:text-ink-mute/70 disabled:opacity-50",
        fieldRing,
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export { Input, Textarea };
