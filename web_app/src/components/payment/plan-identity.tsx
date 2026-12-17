import { CalendarCheck, CalendarRange, Trophy } from "lucide-react";

import type { PaymentPlan } from "@/services/paymentService";

export const RECOMMENDED_PAYMENT_PLAN: PaymentPlan =
  "RIJVIA_2_WEEKS";

type PlanIdentityVariant =
  | "home"
  | "selection"
  | "paywall";

type PlanLabelTag =
  | "h3"
  | "p"
  | "span";

type RecommendedBadgeVariant =
  | "floating"
  | "corner"
  | "compact"
  | "inline";

export function PlanGlyph({
  plan,
  className = "h-4 w-4",
}: {
  plan: PaymentPlan;
  className?: string;
}) {
  const iconClass = className;

  switch (plan) {
    case "RIJVIA_1_WEEK":
      return (
        <CalendarCheck
          className={iconClass}
          aria-hidden
        />
      );

    case "RIJVIA_2_WEEKS":
      return (
        <CalendarRange
          className={iconClass}
          aria-hidden
        />
      );

    case "RIJVIA_4_WEEKS":
      return (
        <Trophy
          className={iconClass}
          aria-hidden
        />
      );
  }
}

const WRAPPER_CLASSES: Record<
  PlanIdentityVariant,
  string
> = {
  home:
    "mb-3 flex min-w-0 items-center justify-center gap-2 text-center",
  selection:
    "flex min-w-0 items-center justify-center gap-2 text-center",
  paywall:
    "col-start-1 row-start-1 flex min-w-0 items-center gap-2 md:justify-center md:gap-2.5",
};

const ICON_CLASSES: Record<
  PlanIdentityVariant,
  string
> = {
  home:
    "grid h-8 w-8 shrink-0 place-items-center rounded-xl border xl:h-9 xl:w-9",
  selection:
    "grid h-9 w-9 shrink-0 place-items-center rounded-xl border",
  paywall:
    "grid h-6 w-6 shrink-0 place-items-center rounded-lg border md:h-7 md:w-7",
};

const LABEL_CLASSES: Record<
  PlanIdentityVariant,
  string
> = {
  home:
    "text-center text-lg font-semibold sm:text-xl",
  selection:
    "min-w-0 text-center text-2xl font-semibold",
  paywall:
    "truncate text-sm font-semibold md:whitespace-normal md:text-center md:text-base",
};

export function PlanIdentity({
  plan,
  label,
  featured = false,
  variant,
  labelAs = "span",
}: {
  plan: PaymentPlan;
  label: string;
  featured?: boolean;
  variant: PlanIdentityVariant;
  labelAs?: PlanLabelTag;
}) {
  const Label = labelAs;

  const iconTone = featured
    ? "border-primary bg-primary text-primary-foreground shadow-sm"
    : "border-primary/15 bg-primary/10 text-primary";

  const labelTone =
    variant === "home"
      ? featured
        ? "text-secondary-foreground"
        : "text-secondary"
      : "text-foreground";

  return (
    <div className={WRAPPER_CLASSES[variant]}>
      <span
        className={[
          ICON_CLASSES[variant],
          iconTone,
        ].join(" ")}
      >
        <PlanGlyph plan={plan} />
      </span>

      <Label
        className={[
          LABEL_CLASSES[variant],
          labelTone,
        ].join(" ")}
      >
        {label}
      </Label>
    </div>
  );
}

export function RecommendedPlanAccent() {
  return (
    <div className="pointer-events-none absolute inset-0 rounded-2xl border-t-[3px] border-primary md:rounded-2xl xl:rounded-3xl" />
  );
}

const BADGE_VARIANTS: Record<
  RecommendedBadgeVariant,
  string
> = {
  floating:
    "absolute left-1/2 top-0 inline-flex h-8 -translate-x-1/2 -translate-y-1/2 px-4 text-xs ring-2 ring-background sm:text-sm",
  corner:
    "absolute end-4 top-4 inline-flex h-7 px-3 text-xs ring-2 ring-background",
  compact:
    "hidden md:absolute md:-top-3 md:end-3 md:inline-flex md:h-7 md:px-2.5 md:text-[11px] md:ring-2 md:ring-background",
  inline:
    "relative inline-flex h-5 px-2 text-[9px] shadow-none ring-1 ring-primary/15 md:hidden",
};

export function RecommendedPlanBadge({
  label,
  variant,
  featured = true,
}: {
  label: string;
  variant: RecommendedBadgeVariant;
  featured?: boolean;
}) {
  return (
    <span
      className={[
        "z-20 items-center whitespace-nowrap rounded-md font-semibold shadow-md",
        featured ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground",
        BADGE_VARIANTS[variant],
      ].join(" ")}
    >
      {label}
    </span>
  );
}
