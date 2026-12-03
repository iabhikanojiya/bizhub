import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cn } from "@/lib/utils";

const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root>
>(({ className, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn("text-sm font-semibold text-ink", className)}
    {...props}
  />
));
Label.displayName = "Label";

export function Field({
  label,
  required,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const id = React.useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  // Connect the label/hint/error to a single native input child (Input, Textarea, input, select).
  // Composite controls (e.g. Radix Select) keep their own aria-label.
  let control = children;
  if (React.isValidElement(children)) {
    const el = children as React.ReactElement<Record<string, unknown>>;
    const name = typeof el.type === "string" ? el.type : (el.type as { displayName?: string })?.displayName;
    const native = name === "input" || name === "textarea" || name === "select" || name === "Input" || name === "Textarea";
    if (native) {
      control = React.cloneElement(el, {
        id: (el.props.id as string | undefined) ?? id,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        "aria-required": required ? true : undefined,
      });
    }
  }
  const controlId = React.isValidElement(control) ? ((control.props as { id?: string }).id ?? undefined) : undefined;

  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={controlId}>
        {label} {required && <span className="font-normal text-brand-600" aria-hidden="true">*</span>}
      </Label>
      {control}
      {hint && !error && <p id={hintId} className="text-[13px] leading-relaxed text-ink-mute">{hint}</p>}
      {error && <p id={errorId} className="text-[13px] font-medium text-red-700" role="alert">{error}</p>}
    </div>
  );
}

export { Label };
