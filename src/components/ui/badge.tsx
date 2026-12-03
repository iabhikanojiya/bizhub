import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/** Restrained trust markers — small, quiet, never shouty. */
const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
  {
    variants: {
      variant: {
        default: "border-stone-300 bg-white text-stone-600",
        verified: "border-moss-700/30 bg-moss-100 text-moss-800",
        claimed: "border-stone-400 bg-stone-100 text-stone-700",
        unclaimed: "border-dashed border-stone-400 bg-transparent text-stone-500",
        pending: "border-amber-700/30 bg-amber-50 text-amber-800",
        published: "border-moss-700/30 bg-moss-100 text-moss-800",
        draft: "border-stone-300 bg-stone-100 text-stone-500",
        closed: "border-stone-300 bg-stone-200 text-stone-600",
        expired: "border-red-800/25 bg-red-50 text-red-800",
        new: "border-brand-600/30 bg-brand-50 text-brand-700",
        contacted: "border-stone-400 bg-stone-100 text-stone-700",
        in_progress: "border-amber-700/30 bg-amber-50 text-amber-800",
        admin: "border-stone-500 bg-stone-800 text-white",
        company: "border-stone-400 bg-white text-stone-700",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
