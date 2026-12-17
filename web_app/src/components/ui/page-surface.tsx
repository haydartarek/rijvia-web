"use client";

import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/utils";

type MetricTone = "default" | "primary" | "success" | "warning" | "danger";

export const LEARNING_PAGE_BACKGROUND_CLASS =
  "min-h-screen rijvia-learning-page-background";
export const LEARNING_PAGE_CONTAINER_CLASS =
  "container mx-auto px-4 pt-8 pb-8 md:pt-8 md:pb-12";
export const LEARNING_SECTION_CLASS =
  "rounded-3xl border border-border/50 bg-card/80 p-6 sm:p-5";
export const LEARNING_CARD_CLASS =
  "group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border/50 bg-card/90 shadow-sm transition-colors hover:border-primary/40";
export const LEARNING_CARD_TITLE_CLASS =
  "max-w-full break-words text-lg font-semibold leading-snug tracking-tight text-foreground sm:text-xl";
export const LEARNING_SECTION_TITLE_CLASS =
  "break-words text-lg font-semibold tracking-normal text-foreground sm:text-xl";
export const LEARNING_SECTION_DESCRIPTION_CLASS =
  "break-words text-xs leading-5 text-muted-foreground sm:text-sm";

const METRIC_TONE_CLASSES: Record<MetricTone, string> = {
  default: "text-foreground",
  primary: "text-primary",
  success: "text-green-600",
  warning: "text-amber-600",
  danger: "text-destructive",
};

const METRIC_ICON_TONE_CLASSES: Record<MetricTone, string> = {
  default:
    "bg-muted/70 text-foreground/70 ring-1 ring-border/50 dark:bg-muted/40 dark:text-foreground/80",
  primary:
    "bg-primary/10 text-primary ring-1 ring-primary/15 dark:bg-primary/15 dark:text-primary",
  success:
    "bg-green-50 text-green-800 ring-1 ring-green-300 dark:bg-green-950/40 dark:text-green-300 dark:ring-green-800/60",
  warning:
    "bg-amber-100 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:ring-amber-900/40",
  danger:
    "bg-red-100 text-red-700 ring-1 ring-red-200 dark:bg-red-900/30 dark:text-red-400 dark:ring-red-900/40",
};

export function PageHeroSurface({
  children,
  className,
  contentClassName,
}: {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <section
      className={cn(
        "relative min-w-0 max-w-full overflow-hidden rounded-2xl border border-primary/15 bg-card/95 shadow-sm",
        className,
      )}
    >
      <div
        className={cn(
          "relative min-w-0 space-y-3 border-s-4 border-primary px-4 py-6 sm:px-6 sm:py-7",
          contentClassName,
        )}
      >
        {children}
      </div>
    </section>
  );
}

export function PageHeroEyebrow({
  children,
  className,
  as: Component = "p",
}: {
  children: ReactNode;
  className?: string;
  as?: ElementType;
}) {
  return (
    <Component
      className={cn(
        "min-w-0 break-words text-sm font-semibold text-primary",
        className,
      )}
    >
      {children}
    </Component>
  );
}

export function PageHeroTitle({
  children,
  className,
  as: Component = "h1",
}: {
  children: ReactNode;
  className?: string;
  as?: ElementType;
}) {
  return (
    <Component
      className={cn(
        "min-w-0 break-words text-2xl font-semibold tracking-normal text-foreground sm:text-3xl",
        className,
      )}
    >
      {children}
    </Component>
  );
}

export function PageHeroDescription({
  children,
  className,
  as: Component = "p",
}: {
  children: ReactNode;
  className?: string;
  as?: ElementType;
}) {
  return (
    <Component
      className={cn(
        "min-w-0 break-words text-sm font-medium leading-6 text-muted-foreground",
        className,
      )}
    >
      {children}
    </Component>
  );
}

export function PageSectionSurface({
  title,
  description,
  actions,
  children,
  className,
  contentClassName,
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <section
      className={cn(
        "min-w-0 rounded-2xl border border-border/60 bg-card/90 p-4 shadow-sm sm:p-5",
        className,
      )}
    >
      {title || description || actions ? (
        <div className="mb-4 flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-1">
            {title ? (
              <h2 className={LEARNING_SECTION_TITLE_CLASS}>
                {title}
              </h2>
            ) : null}
            {description ? (
              <p className={LEARNING_SECTION_DESCRIPTION_CLASS}>
                {description}
              </p>
            ) : null}
          </div>
          {actions ? <div className="min-w-0 shrink-0">{actions}</div> : null}
        </div>
      ) : null}

      <div className={cn("min-w-0 space-y-3", contentClassName)}>
        {children}
      </div>
    </section>
  );
}

export function PageMetricCard({
  icon,
  label,
  value,
  hint,
  tone = "default",
  size = "default",
  mobileStacked = false,
  className,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: MetricTone;
  size?: "default" | "sm";
  mobileStacked?: boolean;
  className?: string;
}) {
  const isSmall = size === "sm";

  return (
    <div
      data-testid={mobileStacked ? "dashboard-stat-card" : undefined}
      data-stat-kind={mobileStacked ? "summary" : undefined}
      className={cn(
        isSmall
          ? "min-w-0 rounded-xl border border-border/60 bg-background/80 p-2 shadow-sm"
          : "min-w-0 rounded-2xl border border-border/60 bg-background/80 p-4 shadow-sm",
        className,
      )}
    >
      {mobileStacked ? (
        <div
          className={cn(
            "grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start justify-items-stretch text-start",
            isSmall ? "gap-x-2.5 gap-y-1" : "gap-x-3 gap-y-1.5",
          )}
        >
          <div
            data-testid="dashboard-stat-icon"
            className={cn(
              "col-start-1 row-start-1 shrink-0",
              isSmall
                ? "flex h-6 w-6 items-center justify-center rounded-lg [&>svg]:h-3.5 [&>svg]:w-3.5"
                : "flex h-8 w-8 items-center justify-center rounded-xl [&>svg]:h-4 [&>svg]:w-4",
              METRIC_ICON_TONE_CLASSES[tone],
            )}
          >
            {icon}
          </div>
          <p
            data-testid="dashboard-stat-label"
            className={cn(
              "col-start-2 row-start-1 min-w-0 max-w-full break-words text-xs font-semibold leading-4 tracking-normal text-muted-foreground",
              isSmall
                ? "text-[11px] leading-4"
                : "text-xs leading-5",
            )}
          >
            {label}
          </p>
          <p
            data-testid="dashboard-stat-value"
            className={cn(
              "col-start-2 row-start-2 min-w-0 max-w-full break-words justify-self-start",
              isSmall
                ? "text-sm font-bold leading-5 tracking-normal"
                : "text-lg font-semibold leading-6 tracking-normal sm:text-xl",
              METRIC_TONE_CLASSES[tone],
            )}
          >
            {value}
          </p>
          {hint ? (
            <p
              className={cn(
                "col-start-2 row-start-3 min-w-0 max-w-full break-words font-medium text-foreground/80",
                isSmall
                  ? "text-[11px] leading-4"
                  : "text-xs leading-4 sm:text-sm sm:leading-5",
              )}
            >
              {hint}
            </p>
          ) : null}
        </div>
      ) : (
        <>
          <div
            className={cn(
              "flex items-start justify-between",
              isSmall ? "gap-1" : "gap-3",
            )}
          >
            <div
              className={cn(
                isSmall
                  ? "flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg [&>svg]:h-3.5 [&>svg]:w-3.5"
                  : "flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl [&>svg]:h-4 [&>svg]:w-4",
                METRIC_ICON_TONE_CLASSES[tone],
              )}
            >
              {icon}
            </div>
            <p
              className={cn(
                isSmall
                  ? "break-words text-[13px] font-semibold leading-4 tracking-normal"
                  : "break-words text-xl font-semibold tracking-normal sm:text-2xl",
                METRIC_TONE_CLASSES[tone],
              )}
            >
              {value}
            </p>
          </div>

          <div
            className={cn(isSmall ? "mt-0.5 space-y-0" : "mt-2 space-y-0.5")}
          >
            <p
              className={cn(
                "break-words font-semibold text-muted-foreground",
                isSmall
                  ? "text-[11px]"
                  : "text-[11px]",
              )}
            >
              {label}
            </p>
            {hint ? (
              <p
                className={cn(
                  "break-words font-medium text-foreground/80",
                  isSmall
                    ? "text-[11px] leading-4"
                    : "text-xs leading-4 sm:text-sm sm:leading-5",
                )}
              >
                {hint}
              </p>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

