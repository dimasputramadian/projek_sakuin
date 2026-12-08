"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

type TooltipSide = "top" | "bottom";

interface TooltipProps {
  /** Teks yang menjelaskan fungsi kontrol yang dibungkus. */
  label: string;
  /** Elemen pemicu (tombol atau tautan). */
  children: React.ReactElement;
  side?: TooltipSide;
  className?: string;
}

interface TooltipChildProps {
  "aria-describedby"?: string;
  onPointerEnter?: React.PointerEventHandler<HTMLElement>;
  onPointerLeave?: React.PointerEventHandler<HTMLElement>;
  onFocus?: React.FocusEventHandler<HTMLElement>;
  onBlur?: React.FocusEventHandler<HTMLElement>;
}

interface TooltipPosition {
  top: number;
  left: number;
  placement: TooltipSide;
}

const VIEWPORT_PADDING = 8;
const TRIGGER_GAP = 8;
const SHOW_DELAY = 120;

export function Tooltip({
  label,
  children,
  side = "top",
  className,
}: TooltipProps) {
  const id = React.useId();
  const [open, setOpen] = React.useState(false);
  const [measured, setMeasured] = React.useState(false);
  const [position, setPosition] = React.useState<TooltipPosition>({
    top: 0,
    left: 0,
    placement: side,
  });

  const triggerRef = React.useRef<HTMLElement | null>(null);
  const tooltipRef = React.useRef<HTMLDivElement | null>(null);
  const showTimer = React.useRef<number | null>(null);

  const clearShowTimer = React.useCallback(() => {
    if (showTimer.current !== null) {
      window.clearTimeout(showTimer.current);
      showTimer.current = null;
    }
  }, []);

  const updatePosition = React.useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const tooltip = tooltipRef.current;
    const rect = trigger.getBoundingClientRect();
    const width = tooltip?.offsetWidth ?? 0;
    const height = tooltip?.offsetHeight ?? 0;
    const half = width / 2;

    // Jaga tooltip tetap di dalam viewport meski trigger berada di tepi layar.
    const minCenter = VIEWPORT_PADDING + half;
    const maxCenter = window.innerWidth - VIEWPORT_PADDING - half;
    const center = Math.min(
      Math.max(rect.left + rect.width / 2, minCenter),
      maxCenter
    );

    const spaceAbove = rect.top;
    const spaceBelow = window.innerHeight - rect.bottom;
    const needed = height + TRIGGER_GAP + VIEWPORT_PADDING;

    let placement: TooltipSide = side;
    if (side === "top" && spaceAbove < needed && spaceBelow > spaceAbove) {
      placement = "bottom";
    } else if (
      side === "bottom" &&
      spaceBelow < needed &&
      spaceAbove > spaceBelow
    ) {
      placement = "top";
    }

    const top =
      placement === "bottom"
        ? rect.bottom + TRIGGER_GAP
        : rect.top - TRIGGER_GAP - height;

    setPosition({
      top: Math.max(VIEWPORT_PADDING, top),
      left: center,
      placement,
    });
    setMeasured(true);
  }, [side]);

  const hide = React.useCallback(() => {
    clearShowTimer();
    setOpen(false);
    setMeasured(false);
  }, [clearShowTimer]);

  const show = React.useCallback(
    (element: HTMLElement, immediate = false) => {
      triggerRef.current = element;
      clearShowTimer();

      if (immediate) {
        setOpen(true);
        return;
      }

      showTimer.current = window.setTimeout(() => {
        showTimer.current = null;
        setOpen(true);
      }, SHOW_DELAY);
    },
    [clearShowTimer]
  );

  React.useEffect(() => () => clearShowTimer(), [clearShowTimer]);

  // Ukur tooltip setelah tampil, lalu posisikan ulang saat halaman bergeser.
  React.useEffect(() => {
    if (!open) return;

    updatePosition();

    const handleReposition = () => updatePosition();
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open, label, updatePosition]);

  React.useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, hide]);

  const child = React.Children.only(children) as React.ReactElement<
    Record<string, unknown>
  >;
  const childProps = child.props as TooltipChildProps;

  const describedBy = open
    ? [childProps["aria-describedby"], id].filter(Boolean).join(" ")
    : childProps["aria-describedby"];

  const trigger = React.cloneElement(child, {
    "aria-describedby": describedBy,
    onPointerEnter: (event: React.PointerEvent<HTMLElement>) => {
      childProps.onPointerEnter?.(event);
      // Jangan tampilkan tooltip dari sentuhan; mobile tetap nyaman.
      if (event.pointerType === "touch") return;
      show(event.currentTarget);
    },
    onPointerLeave: (event: React.PointerEvent<HTMLElement>) => {
      childProps.onPointerLeave?.(event);
      hide();
    },
    onFocus: (event: React.FocusEvent<HTMLElement>) => {
      childProps.onFocus?.(event);
      // Hanya fokus keyboard (:focus-visible), bukan fokus akibat tap.
      if (!event.currentTarget.matches(":focus-visible")) return;
      show(event.currentTarget, true);
    },
    onBlur: (event: React.FocusEvent<HTMLElement>) => {
      childProps.onBlur?.(event);
      hide();
    },
  });

  return (
    <>
      {trigger}
      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={tooltipRef}
              id={id}
              role="tooltip"
              data-placement={position.placement}
              className={cn("sakuin-tooltip", className)}
              style={{
                top: `${position.top}px`,
                left: `${position.left}px`,
                visibility: measured ? "visible" : "hidden",
              }}
            >
              {label}
            </div>,
            document.body
          )
        : null}
    </>
  );
}
