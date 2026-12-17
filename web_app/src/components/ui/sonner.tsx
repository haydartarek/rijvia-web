"use client";

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

// ─── Constants ───────────────────────────────────────────

const TOAST_ICONS: ToasterProps["icons"] = {
  success: <CircleCheckIcon className="size-4" />,
  info: <InfoIcon className="size-4" />,
  warning: <TriangleAlertIcon className="size-4" />,
  error: <OctagonXIcon className="size-4" />,
  loading: <Loader2Icon className="size-4 animate-spin" />,
};

const TOAST_STYLE: React.CSSProperties = {
  "--normal-bg": "var(--color-popover)",
  "--normal-text": "var(--color-popover-foreground)",
  "--normal-border": "var(--color-border)",
  "--border-radius": "var(--radius)",
} as React.CSSProperties;

// Same surface as every other panel; only the icon carries the status colour.
// The shape of each icon already tells the types apart, so colour is never the only cue.
const TOAST_CLASS_NAMES: NonNullable<ToasterProps["toastOptions"]>["classNames"] = {
  toast: "shadow-md",
  success: "[&_[data-icon]]:text-emerald-700 dark:[&_[data-icon]]:text-emerald-300",
  error: "[&_[data-icon]]:text-destructive dark:[&_[data-icon]]:text-red-300",
  warning: "[&_[data-icon]]:text-amber-700 dark:[&_[data-icon]]:text-amber-300",
  info: "[&_[data-icon]]:text-brand-navy dark:[&_[data-icon]]:text-slate-300",
};

// ─── Component ───────────────────────────────────────────

function Toaster({ ...props }: ToasterProps) {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={TOAST_ICONS}
      style={TOAST_STYLE}
      toastOptions={{ classNames: TOAST_CLASS_NAMES }}
      {...props}
    />
  );
}

export { Toaster };
