"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertCircle,
  AlertTriangle,
  BarChart2,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/language-context";

// ─── Types ───────────────────────────────────────────────

interface ErrorPattern {
  pattern: string;
  patternKey: string;
  count: number;
  percentage: number;
  severity: "HIGH" | "MEDIUM" | "LOW";
}

// ─── Constants (label/sub use translation keys) ──────────

const STAT_CARDS = [
  {
    labelKey: "error_patterns.metric_total_label",
    subKey: "error_patterns.metric_total_sub",
    valueKey: "total" as const,
    valueClass: "text-foreground",
    icon: BarChart2,
    iconBg: "bg-secondary/10 text-secondary",
  },
  {
    labelKey: "error_patterns.metric_critical_label",
    subKey: "error_patterns.metric_critical_sub",
    valueKey: "high" as const,
    valueClass: "text-destructive",
    icon: AlertCircle,
    iconBg: "bg-destructive/10 text-destructive",
  },
  {
    labelKey: "error_patterns.metric_important_label",
    subKey: "error_patterns.metric_important_sub",
    valueKey: "medium" as const,
    valueClass: "text-primary",
    icon: AlertTriangle,
    iconBg: "bg-primary/10 text-primary",
  },
  {
    labelKey: "error_patterns.metric_top_label",
    subKey: null, // dynamic — uses topLabel from stats
    valueKey: "topCount" as const,
    valueClass: "text-secondary",
    icon: TrendingUp,
    iconBg: "bg-secondary/10 text-secondary",
  },
] as const;

// ─── Component ───────────────────────────────────────────

export function ErrorSummary({
  totalErrors,
  patterns,
  compact = false,
}: {
  totalErrors: number;
  patterns: ErrorPattern[];
  compact?: boolean;
}) {
  const { t } = useLanguage();

  const stats = useMemo(
    () => ({
      total: totalErrors,
      high: patterns.filter((p) => p.severity === "HIGH").length,
      medium: patterns.filter((p) => p.severity === "MEDIUM").length,
      topCount: patterns[0]?.count ?? 0,
      topLabel: patterns[0]?.patternKey
        ? t(patterns[0].patternKey)
        : t("error_patterns.metric_no_patterns"),
    }),
    [totalErrors, patterns, t],
  );

  return (
    <Card className={compact ? "overflow-hidden rounded-2xl border border-border/60 bg-card/90 shadow-sm" : "overflow-hidden rounded-2xl border border-border bg-card shadow-sm"}>
      <CardHeader className={compact ? "hidden" : "pb-3"}>
        <CardTitle className="text-lg font-semibold tracking-tight text-secondary">
          {t("error_patterns.summary_title")}
        </CardTitle>
      </CardHeader>
      <CardContent className={compact ? "p-0" : undefined}>
        <div className={compact ? "grid gap-px bg-border/60 sm:grid-cols-2 lg:grid-cols-4" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-4"}>
          {STAT_CARDS.map(
            ({
              labelKey,
              subKey,
              valueKey,
              valueClass,
              icon: Icon,
              iconBg,
            }) => (
              <div
                key={labelKey}
                data-testid="error-summary-card"
                className={compact ? "relative overflow-hidden bg-card px-4 py-4 sm:px-5" : "group relative overflow-hidden rounded-2xl border border-border bg-card p-4 shadow-sm"}
              >
                <div className={compact ? "hidden" : "pointer-events-none absolute inset-0 ring-1 ring-border/60"} />
                <div
                  data-testid="error-summary-content"
                  className="relative flex min-w-0 items-start gap-3 text-start"
                >
                  <div
                    data-testid="error-summary-icon"
                    className={cn(
                      compact
                        ? "flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl bg-background/60"
                        : "flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl border border-border bg-background/60 shadow-sm",
                      iconBg,
                    )}
                  >
                    <Icon className="h-4 w-4" aria-hidden />
                  </div>
                  <div className="min-w-0 max-w-full flex-1 text-start">
                    <p
                      data-testid="error-summary-label"
                      className={compact ? "break-words text-sm font-semibold text-foreground/80" : "break-words text-xs font-semibold text-muted-foreground"}
                    >
                      {t(labelKey)}
                    </p>
                    <p
                      data-testid="error-summary-value"
                      className={cn(
                        "mt-1 break-words text-2xl font-semibold tracking-tight sm:mt-0.5",
                        valueClass,
                      )}
                    >
                      {stats[valueKey]}
                    </p>
                    <p
                      data-testid="error-summary-description"
                      className={compact ? "mt-1 break-words text-sm leading-5 text-muted-foreground" : "mt-1 line-clamp-2 break-words text-xs text-muted-foreground sm:mt-0.5 sm:line-clamp-1"}
                    >
                      {valueKey === "topCount"
                        ? stats.topLabel
                        : subKey
                          ? t(subKey)
                          : ""}
                    </p>
                  </div>
                </div>
              </div>
            ),
          )}
        </div>
      </CardContent>
    </Card>
  );
}
