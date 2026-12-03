import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold tracking-tight transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer active:scale-[0.98] motion-reduce:active:scale-100",
  {
    variants: {
      variant: {
        // Ink = primary brand button (industrial, confident)
        default: "bg-ink text-white shadow-sm hover:bg-ink-soft",
        // Ember = accent for the single most important CTA on a surface
        accent: "bg-brand-600 text-white shadow-[0_8px_20px_-8px_rgba(0,110,250,0.6)] hover:bg-brand-700",
        secondary: "bg-stone-900 text-white hover:bg-stone-700",
        outline: "border border-stone-200 bg-white text-ink shadow-sm hover:border-stone-300 hover:bg-paper",
        ghost: "text-ink-soft hover:bg-cream hover:text-ink",
        destructive: "bg-red-700 text-white hover:bg-red-800",
        success: "bg-moss-800 text-white hover:bg-moss-700",
      },
      size: {
        default: "h-11 px-5",
        sm: "h-10 px-4 text-[13px]",
        lg: "h-12 px-7 text-[15px]",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
