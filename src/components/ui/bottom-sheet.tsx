"use client";

import { useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";

/** Wrap a link or button inside a sheet to close the sheet when it's tapped. */
export const SheetClose = DialogPrimitive.Close;

/** Shared row style for tappable items in a sheet. */
export const sheetItemClass =
  "flex min-h-14 w-full items-center gap-3.5 rounded-2xl px-4 text-[15px] font-medium text-ink transition-colors active:bg-stone-100";

/**
 * Mobile bottom sheet: slides up from the bottom, closes on backdrop tap, Escape,
 * or dragging the handle down.
 */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  showTitle = false,
  trigger,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Accessible name; shown as a heading when showTitle is set. */
  title: string;
  showTitle?: boolean;
  /** Element that opens the sheet (rendered as-is). */
  trigger?: React.ReactElement;
  children: React.ReactNode;
}) {
  const [dragY, setDragY] = useState(0);
  const startY = useRef<number | null>(null);

  function endDrag() {
    if (dragY > 80) onOpenChange(false);
    startY.current = null;
    setDragY(0);
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="sheet-overlay fixed inset-0 z-50 bg-ink/40 backdrop-blur-[2px]" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="sheet-content fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-[28px] bg-white px-3 pb-[max(env(safe-area-inset-bottom),12px)] shadow-[0_-20px_60px_-20px_rgba(22,25,29,0.35)] focus:outline-none"
          style={dragY ? { transform: `translateY(${dragY}px)`, transition: "none" } : undefined}
        >
          <div
            className="flex touch-none justify-center pb-3 pt-3"
            onPointerDown={(e) => {
              startY.current = e.clientY;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (startY.current !== null) setDragY(Math.max(0, e.clientY - startY.current));
            }}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            aria-hidden="true"
          >
            <span className="h-1.5 w-10 rounded-full bg-stone-300" />
          </div>
          <DialogPrimitive.Title className={showTitle ? "px-4 pb-2 font-display text-lg font-semibold tracking-tight text-ink" : "sr-only"}>
            {title}
          </DialogPrimitive.Title>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
