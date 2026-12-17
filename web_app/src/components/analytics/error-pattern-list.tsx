"use client";

import { useState } from "react";
import Link from "@/components/localized-link";
import {
  ChevronDown,
  ChevronUp,
  Lightbulb,
  AlertCircle,
  AlertTriangle,
  Info,
  PenLine,
  BookOpen,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/language-context";

// ─── Types ───────────────────────────────────────────────

export interface ErrorPatternViewModel {
  pattern: string;
  patternKey: string;
  descriptionKey: string;
  count: number;
  percentage: number;
  severity: "HIGH" | "MEDIUM" | "LOW";
  uniqueQuestions: number;
  affectedCategories: string[];
  analysisGroups: Array<{
    groupType:
      | "CATEGORY"
      | "TRAFFIC_SIGN_FAMILY"
      | "LEGAL_CONCEPT"
      | "REPEATED_MISCONCEPTION";
    code: string;
    label: string;
    labelKey?: string;
    count: number;
  }>;
  recommendation: string;
  recommendationKey: string;
  exampleQuestions: number[];
  previousCount: number | null;
  currentCount: number;
  delta: number | null;
  trend: "IMPROVED" | "UNCHANGED" | "WORSENED" | "INSUFFICIENT_DATA";
  recentAttemptsCount: number;
  lastCalculatedAt: string | null;
}

// ─── Constants (labels use translation keys) ─────────────

const SEVERITY_CONFIG = {
  HIGH: {
    bar: "bg-destructive",
    text: "text-destructive",
    bg: "bg-destructive/[0.07]",
    border: "border-destructive/30",
    badgeBg: "bg-destructive/10 text-destructive border-destructive/20",
    labelKey: "error_patterns.severity_critical",
  },
  MEDIUM: {
    bar: "bg-primary",
    text: "text-primary",
    bg: "bg-primary/[0.07]",
    border: "border-primary/30",
    badgeBg: "bg-primary/10 text-primary border-primary/20",
    labelKey: "error_patterns.severity_important",
  },
  LOW: {
    bar: "bg-secondary/60",
    text: "text-secondary",
    bg: "bg-secondary/[0.05]",
    border: "border-secondary/20",
    badgeBg: "bg-secondary/10 text-secondary border-secondary/20",
    labelKey: "error_patterns.severity_minor",
  },
} as const;

// ─── Severity icon helper ─────────────────────────────────

function SeverityIcon({
  severity,
  className,
}: {
  severity: "HIGH" | "MEDIUM" | "LOW";
  className?: string;
}) {
  if (severity === "HIGH") return <AlertCircle className={className} />;
  if (severity === "MEDIUM") return <AlertTriangle className={className} />;
  return <Info className={className} />;
}

const MAX_VISIBLE_QUESTIONS = 5;

// ─── Component ───────────────────────────────────────────

export function ErrorPatternList({
  patterns,
  compact = false,
}: {
  patterns: ErrorPatternViewModel[];
  compact?: boolean;
}) {
  const { t, language } = useLanguage();
  const [expandedPattern, setExpandedPattern] = useState<string | null>(null);

  const toggle = (key: string) =>
    setExpandedPattern((prev) => (prev === key ? null : key));

  return (
    <div className={compact ? "divide-y divide-border/60 overflow-hidden rounded-2xl border border-border/60 bg-card/70" : "space-y-4"}>
      {patterns.map((pattern, index) => {
        const cfg = SEVERITY_CONFIG[pattern.severity];
        const isExpanded = expandedPattern === pattern.pattern;
        const practiceHref = "/practice";
        const trendKey = {
          IMPROVED: "error_patterns.trend_improved",
          UNCHANGED: "error_patterns.trend_unchanged",
          WORSENED: "error_patterns.trend_worsened",
          INSUFFICIENT_DATA: "error_patterns.trend_insufficient",
        }[pattern.trend];
        const locale = {
          ar: "ar-BE-u-ca-gregory",
          en: "en-BE-u-ca-gregory",
          nl: "nl-BE-u-ca-gregory",
          fr: "fr-BE-u-ca-gregory",
        }[language];
        const lastUpdated = pattern.lastCalculatedAt
          ? new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
              new Date(pattern.lastCalculatedAt),
            )
          : null;

        return (
          <Card
            key={pattern.pattern}
            data-testid="error-pattern-card"
            className={cn(
              compact
                ? "rounded-none border-0 bg-transparent shadow-none"
                : "rounded-2xl border-2 transition shadow-sm",
              !compact && cfg.border,
            )}
          >
            {/* ── Header (clickable) ── */}
            <CardHeader
              className={cn(compact ? "cursor-pointer bg-transparent px-4 py-3 sm:px-5" : "cursor-pointer py-6 px-6", !compact && cfg.bg)}
              onClick={() => toggle(pattern.pattern)}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <div
                      className={cn(
                        compact
                          ? "flex h-7 w-7 items-center justify-center"
                          : "w-7 h-7 rounded-lg flex items-center justify-center",
                        !compact && cfg.badgeBg,
                        compact && cfg.text,
                      )}
                    >
                      <SeverityIcon
                        severity={pattern.severity}
                        className="w-4 h-4"
                      />
                    </div>
                    <Badge
                      className={cn(
                        compact
                          ? "border-0 bg-transparent p-0 text-xs font-semibold shadow-none"
                          : "border text-xs font-semibold",
                        compact ? cfg.text : cfg.badgeBg,
                      )}
                    >
                      {t(cfg.labelKey)}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      #{index + 1}
                    </span>
                  </div>
                  <CardTitle className={compact ? "text-sm font-semibold text-foreground" : "text-lg font-semibold"}>
                    {t(pattern.patternKey)}
                  </CardTitle>
                  <p className={compact ? "mt-1 text-sm leading-5 text-muted-foreground" : "text-sm font-medium text-muted-foreground"}>
                    {t(pattern.descriptionKey)}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                  <span className={cn(compact ? "text-base font-bold" : "text-3xl font-semibold", cfg.text)}>
                    {pattern.count}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {t("error_patterns.errors_label")}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-muted-foreground mt-1" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-muted-foreground mt-1" />
                  )}
                </div>
              </div>
            </CardHeader>

            {/* ── Content ── */}
            <CardContent className={compact ? "space-y-3 border-t border-border/50 px-4 py-4 sm:px-5" : "px-6 py-5 space-y-4"}>
              <div className={compact ? "grid grid-cols-2 border-y border-border/60 sm:grid-cols-4" : "grid grid-cols-2 gap-2 sm:grid-cols-4"}>
                <div className={compact ? "px-3 py-2.5 text-center" : "rounded-xl border border-border/50 bg-background/70 p-3 text-center"}>
                  <p className="text-xs text-muted-foreground">
                    {t("error_patterns.previous_value")}
                  </p>
                  <p className={compact ? "mt-1 text-base font-bold" : "mt-1 text-lg font-semibold"}>
                    {pattern.previousCount ?? "—"}
                  </p>
                </div>
                <div className={compact ? "px-3 py-2.5 text-center" : "rounded-xl border border-border/50 bg-background/70 p-3 text-center"}>
                  <p className="text-xs text-muted-foreground">
                    {t("error_patterns.current_value")}
                  </p>
                  <p className={cn(compact ? "mt-1 text-base font-bold" : "mt-1 text-lg font-semibold", cfg.text)}>
                    {pattern.currentCount}
                  </p>
                </div>
                <div className={compact ? "px-3 py-2.5 text-center" : "rounded-xl border border-border/50 bg-background/70 p-3 text-center"}>
                  <p className="text-xs text-muted-foreground">
                    {t("error_patterns.change")}
                  </p>
                  <p className={compact ? "mt-1 text-base font-bold" : "mt-1 text-lg font-semibold"}>
                    {pattern.delta === null
                      ? "—"
                      : `${pattern.delta > 0 ? "+" : ""}${pattern.delta}`}
                  </p>
                </div>
                <div className={compact ? "flex min-w-0 items-center justify-center px-3 py-2.5 text-center" : "flex min-w-0 items-center justify-center rounded-xl border border-border/50 bg-background/70 p-3 text-center"}>
                  <Badge className={cn(compact ? "max-w-full whitespace-normal border-0 bg-transparent p-0 shadow-none" : "max-w-full whitespace-normal", compact ? cfg.text : cfg.badgeBg)}>
                    {t(trendKey)}
                  </Badge>
                </div>
              </div>

              {pattern.trend === "INSUFFICIENT_DATA" ? (
                <p className={compact ? "hidden" : "text-center text-xs text-muted-foreground"}>
                  {t("error_patterns.insufficient_comparison")}
                </p>
              ) : (
                <p className={compact ? "hidden" : "text-center text-xs text-muted-foreground"}>
                  {pattern.delta !== null && pattern.delta < 0
                    ? t("error_patterns.fewer_errors", {
                        count: Math.abs(pattern.delta),
                      })
                    : pattern.delta !== null && pattern.delta > 0
                      ? t("error_patterns.more_errors", {
                          count: pattern.delta,
                        })
                      : t("error_patterns.trend_unchanged")}
                </p>
              )}

              <div className={compact ? "hidden" : "flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground"}>
                <span>
                  {t("error_patterns.recent_attempts", {
                    count: pattern.recentAttemptsCount,
                  })}
                </span>
                {lastUpdated ? (
                  <span>
                    {t("error_patterns.last_updated", { date: lastUpdated })}
                  </span>
                ) : null}
              </div>

              {/* Progress */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-foreground">
                    {t("error_patterns.impact_label")}
                  </span>
                  <span className={cn("font-bold", cfg.text)}>
                    {pattern.percentage.toFixed(1)}%
                  </span>
                </div>
                <Progress
                  value={pattern.percentage}
                  className={cn("h-2 [&>div]:", cfg.bar)}
                />
              </div>

              <p className="text-xs text-muted-foreground">
                {t("error_patterns.unique_questions", {
                  count: pattern.uniqueQuestions,
                })}
              </p>

              {/* Expanded content */}
              {isExpanded && (
                <div className={compact ? "space-y-3 border-t border-border/50 pt-3" : "space-y-4 border-t border-border/50 pt-4"}>
                  {/* Affected categories */}
                  {pattern.affectedCategories.length > 0 && (
                    <div>
                      <h4 className={cn("mb-2 font-bold", compact ? "text-sm text-foreground" : "text-xs text-muted-foreground")}>
                        {t("error_patterns.affected_categories")}
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {pattern.affectedCategories.map((cat) => (
                          <Badge
                            key={cat}
                            variant={compact ? "outline" : "secondary"}
                            className={compact ? "rounded-lg border-border/70 bg-muted/40 px-2.5 py-1 text-xs font-semibold text-foreground shadow-none" : "rounded-md text-xs"}
                          >
                            {cat}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recommendation */}
                  <div className={compact ? "rounded-xl bg-primary/[0.04] p-3 ring-1 ring-primary/15" : "rounded-xl bg-primary/5 border border-primary/20 p-4"}>
                    <h4 className="flex items-center gap-2 text-sm font-semibold text-primary mb-2">
                      <Lightbulb className="w-4 h-4 flex-shrink-0" />
                      {t("error_patterns.recommendation_label")}
                    </h4>
                    <p className="text-sm text-foreground/80">
                      {t(pattern.recommendationKey)}
                    </p>
                  </div>

                  {/* Example questions */}
                  {!compact && pattern.exampleQuestions.length > 0 && (
                    <div>
                      <h4 className={cn("mb-2 font-bold", compact ? "text-sm text-foreground" : "text-xs text-muted-foreground")}>
                        {t("error_patterns.example_questions_label")} (
                        {pattern.exampleQuestions.length})
                      </h4>
                      <div className={compact ? "hidden" : "flex flex-wrap gap-2"}>
                        {pattern.exampleQuestions
                          .slice(0, MAX_VISIBLE_QUESTIONS)
                          .map((qId) => (
                            <Badge
                              key={qId}
                              variant="outline"
                              className="rounded-lg px-3 py-1.5 font-mono text-xs"
                            >
                              Q#{qId}
                            </Badge>
                          ))}
                        {pattern.exampleQuestions.length >
                          MAX_VISIBLE_QUESTIONS && (
                          <Badge variant="outline" className="text-xs">
                            {t("error_patterns.more_questions").replace(
                              "{n}",
                              String(
                                pattern.exampleQuestions.length -
                                  MAX_VISIBLE_QUESTIONS,
                              ),
                            )}
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                    <Button
                      size="sm"
                      variant="default"
                      className={compact ? "h-8 w-auto gap-2 rounded-lg px-3" : "w-full gap-2 rounded-xl shadow-sm sm:w-auto"}
                      asChild
                    >
                      <Link href={practiceHref}>
                        <PenLine className="w-3.5 h-3.5" />
                        {t("error_patterns.practice_pattern")}
                      </Link>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className={compact ? "h-8 w-auto gap-2 rounded-lg px-3" : "w-full gap-2 rounded-xl sm:w-auto"}
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      {t("error_patterns.study_material")}
                    </Button>
                  </div>
                </div>
              )}

              {/* Collapsed CTA */}
              {!isExpanded && (
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    "w-full gap-2 rounded-xl font-semibold border",
                    cfg.border,
                    cfg.text,
                    "hover:opacity-80 transition-opacity",
                  )}
                  onClick={() => toggle(pattern.pattern)}
                >
                  <ChevronDown className="w-4 h-4" />
                  {t("error_patterns.view_details")}
                </Button>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
