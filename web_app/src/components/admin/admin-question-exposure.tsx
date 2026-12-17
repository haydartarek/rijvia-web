"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import Link from "@/components/localized-link";
import { apiClient, logApiError } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/constants";
import { useLanguage } from "@/contexts/language-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface QuestionExposure {
  questionId: number;
  categoryCode: string;
  difficulty: string;
  presentations: number;
}

interface ExposureHealth {
  rarelyExposedQuestions: QuestionExposure[];
  heavilyExposedQuestions: QuestionExposure[];
}

interface CategoryIdentity {
  code: string;
  nameEn: string;
  nameNl: string;
  nameFr: string;
  nameAr: string;
}

export function AdminQuestionExposure() {
  const { t, language } = useLanguage();
  const [health, setHealth] = useState<ExposureHealth | null>(null);
  const [categories, setCategories] = useState<CategoryIdentity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [healthResponse, categoriesResponse] = await Promise.all([
        apiClient.get<ExposureHealth>(
          API_ENDPOINTS.ADMIN.QUIZ_QUESTIONS.BANK_HEALTH,
        ),
        apiClient.get<CategoryIdentity[]>(
          API_ENDPOINTS.ADMIN.QUIZ_QUESTIONS.CATEGORIES_MANAGE,
        ),
      ]);

      if (
        !Array.isArray(healthResponse.data?.rarelyExposedQuestions) ||
        !Array.isArray(healthResponse.data?.heavilyExposedQuestions) ||
        !Array.isArray(categoriesResponse.data)
      ) {
        throw new Error("Theory question exposure response is invalid");
      }

      setHealth(healthResponse.data);
      setCategories(categoriesResponse.data);
    } catch (loadError) {
      logApiError("Failed to load theory question exposure", loadError);
      setError(t("admin.quizzes.health.load_error"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !health) {
    return (
      <section
        className="overflow-hidden rounded-3xl border border-border/50 bg-card shadow-sm"
        data-testid="question-exposure-loading"
      >
        <div className="h-24 animate-pulse bg-primary/[0.05]" />
        <div className="grid gap-3 p-4 sm:p-5 lg:grid-cols-2">
          <div className="h-40 animate-pulse rounded-2xl bg-muted/40" />
          <div className="h-40 animate-pulse rounded-2xl bg-muted/40" />
        </div>
      </section>
    );
  }

  return (
    <section
      className="relative min-w-0 overflow-hidden rounded-3xl border border-border/50 bg-card shadow-sm"
      data-testid="question-exposure-panel"
    >

      <div className="relative space-y-5 p-4 sm:p-5 lg:p-6">
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 text-primary shadow-sm">
              <BarChart3 className="h-5 w-5" />
            </span>

            <div className="min-w-0">
              <p className="text-xs font-bold  text-primary">
                {t("admin.quizzes.health.presentations")}
              </p>
              <h2 className="mt-1 break-words text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                {t("admin.quizzes.health.rarely_exposed")} · {t("admin.quizzes.health.heavily_exposed")}
              </h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void load()}
              disabled={loading}
              aria-label={t("admin.quizzes.health.refresh")}
              className="h-9 w-9 rounded-xl border-border/60 bg-background/80 p-0 shadow-sm"
            >
              <RefreshCw
                className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"}
              />
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="hidden gap-2 rounded-xl border-border/60 bg-background/80 shadow-sm sm:inline-flex"
              asChild
            >
              <Link href="/admin/quizzes">
                {t("admin.quizzes.health.view_questions")}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        {error ? (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-destructive/25 bg-destructive/[0.04] p-3 text-sm text-destructive">
            <span className="flex min-w-0 items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span className="break-words">{error}</span>
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void load()}
              className="shrink-0 rounded-xl"
            >
              {t("admin.quizzes.health.refresh")}
            </Button>
          </div>
        ) : null}

        {health ? (
          <div className="grid min-w-0 gap-3 lg:grid-cols-2">
            <ExposureCard
              title={t("admin.quizzes.health.rarely_exposed")}
              items={health.rarelyExposedQuestions}
              tone="rare"
              categories={categories}
              language={language}
              t={t}
            />
            <ExposureCard
              title={t("admin.quizzes.health.heavily_exposed")}
              items={health.heavilyExposedQuestions}
              tone="heavy"
              categories={categories}
              language={language}
              t={t}
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}

function ExposureCard({
  title,
  items,
  tone,
  categories,
  language,
  t,
}: {
  title: string;
  items: QuestionExposure[];
  tone: "rare" | "heavy";
  categories: CategoryIdentity[];
  language: string;
  t: (key: string) => string;
}) {
  const Icon = tone === "rare" ? TrendingDown : TrendingUp;

  return (
    <article
      className={
        tone === "rare"
          ? "min-w-0 rounded-2xl border border-primary/20 bg-primary/[0.035] p-3.5 sm:p-4"
          : "min-w-0 rounded-2xl border border-border/60 bg-background/65 p-3.5 sm:p-4"
      }
      data-testid={`question-exposure-${tone}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={
              tone === "rare"
                ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                : "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground"
            }
          >
            <Icon className="h-4 w-4" />
          </span>
          <h3 className="min-w-0 break-words text-sm font-semibold text-foreground sm:text-base">
            {title}
          </h3>
        </div>

        <Badge
          variant="outline"
          className="h-7 min-w-7 justify-center rounded-full bg-background/80 px-2.5 font-semibold"
        >
          {items.length}
        </Badge>
      </div>

      {items.length === 0 ? (
        <div className="mt-3 rounded-xl border border-dashed border-border/60 bg-background/50 px-3 py-5 text-center text-xs text-muted-foreground">
          {t("admin.quizzes.health.no_exposure_data")}
        </div>
      ) : (
        <div className="mt-3 grid min-w-0 gap-2 sm:grid-cols-2">
          {items.map((item) => {
            const category = resolveCategoryName(
              item.categoryCode,
              categories,
              language,
            );

            return (
              <Link
                key={item.questionId}
                href={`/admin/quizzes/${item.questionId}/edit`}
                className="group flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border/50 bg-card/90 px-3 py-3 shadow-[0_1px_0_rgb(0_0_0/0.02)] transition hover:-translate-y-0.5 hover:border-primary/35 hover:bg-primary/[0.025] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <div className="min-w-0">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <span className="text-sm font-semibold text-foreground">
                      #{item.questionId}
                    </span>
                    <Badge
                      variant="outline"
                      className="rounded-lg px-1.5 py-0 text-xs font-semibold text-muted-foreground"
                    >
                      {t(`difficulty.${item.difficulty.toLowerCase()}`)}
                    </Badge>
                  </div>

                  {category ? (
                    <p className="mt-1.5 line-clamp-2 text-xs font-semibold leading-4 text-muted-foreground">
                      {category}
                    </p>
                  ) : null}
                </div>

                <div className="shrink-0 text-end">
                  <p className="text-base font-semibold leading-none text-primary">
                    {item.presentations}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-muted-foreground">
                    {t("admin.quizzes.health.presentations")}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </article>
  );
}

function resolveCategoryName(
  code: string,
  categories: CategoryIdentity[],
  language: string,
): string {
  const category = categories.find((item) => item.code === code);
  if (!category) return "";

  if (language === "ar") return category.nameAr;
  if (language === "nl") return category.nameNl;
  if (language === "fr") return category.nameFr;
  return category.nameEn;
}
