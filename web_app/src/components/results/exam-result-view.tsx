"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "@/components/localized-link";
import { ExamQuestionImageFrame } from "@/components/exam/exam-question-image-frame";
import { Button } from "@/components/ui/button";
import {
  PageHeroSurface,
  PageHeroTitle,
  PageMetricCard,
} from "@/components/ui/page-surface";
import {
  ResultAnswerBlock,
} from "@/components/results/result-review";
import { useLanguage } from "@/contexts/language-context";
import { useAuth } from "@/contexts/auth-context";
import { prefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useScrollToTop } from "@/hooks/use-scroll-to-top";
import {
  formatExamDuration,
  localizeExamExplanation,
  localizeExamText,
} from "@/lib/exam-results-presentation";
import { cn } from "@/lib/utils";
import { resolveRijviaMediaUrl } from "@/lib/image-utils";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  Lightbulb,
  RotateCcw,
  Timer,
  TimerOff,
  Trophy,
  XCircle,
} from "lucide-react";

interface BackendCategoryBreakdown {
  categoryId: number;
  categoryCode: string;
  categoryNameEn: string;
  categoryNameAr: string;
  categoryNameNl: string;
  categoryNameFr: string;
  totalQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  accuracyPercentage: number;
  performanceLevel: string;
  isWeakArea: boolean;
}

interface BackendIncorrectQuestion {
  questionId: number;
  questionTextEn: string;
  questionTextAr: string;
  questionTextNl: string;
  questionTextFr: string;
  selectedOptionId: number;
  selectedOptionText: string | null;
  selectedOptionTextEn?: string | null;
  selectedOptionTextAr?: string | null;
  selectedOptionTextNl?: string | null;
  selectedOptionTextFr?: string | null;
  correctOptionId: number;
  correctOptionText: string | null;
  correctOptionTextEn?: string | null;
  correctOptionTextAr?: string | null;
  correctOptionTextNl?: string | null;
  correctOptionTextFr?: string | null;
  explanationEn?: string | null;
  explanationAr?: string | null;
  explanationNl?: string | null;
  explanationFr?: string | null;
  categoryName: string;
  categoryNameEn?: string | null;
  categoryNameAr?: string | null;
  categoryNameNl?: string | null;
  categoryNameFr?: string | null;
  categoryCode: string;
  contentImageUrl?: string;
}

interface AllAnsweredQuestion {
  questionId: number;
  questionTextEn: string;
  questionTextAr: string;
  questionTextNl: string;
  questionTextFr: string;
  selectedOptionText: string | null;
  selectedOptionTextEn?: string | null;
  selectedOptionTextAr?: string | null;
  selectedOptionTextNl?: string | null;
  selectedOptionTextFr?: string | null;
  correctOptionText: string | null;
  correctOptionTextEn?: string | null;
  correctOptionTextAr?: string | null;
  correctOptionTextNl?: string | null;
  correctOptionTextFr?: string | null;
  explanationEn?: string | null;
  explanationAr?: string | null;
  explanationNl?: string | null;
  explanationFr?: string | null;
  categoryName: string;
  categoryNameEn?: string | null;
  categoryNameAr?: string | null;
  categoryNameNl?: string | null;
  categoryNameFr?: string | null;
  categoryCode: string;
  contentImageUrl?: string;
  isCorrect: boolean;
  wasTimeout?: boolean;
  difficulty?: "EASY" | "MEDIUM" | "HARD" | null;
}

export interface ExamResults {
  examId: number;
  userId: number;
  completedAt: string;
  totalQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  scorePercentage: number;
  passed: boolean;
  passingScore: number;
  passingThreshold: number;
  pointsToPass: number;
  timeTakenSeconds: number | null;
  averageTimePerQuestion: number | null;
  answeredCount: number;
  unansweredCount: number;
  weakCategories: string[];
  categoryBreakdown: BackendCategoryBreakdown[];
  incorrectQuestions: BackendIncorrectQuestion[];
  allAnswers: AllAnsweredQuestion[];
}

interface ReviewAnswer {
  questionId: number;
  questionTextEn: string;
  questionTextAr: string;
  questionTextNl: string;
  questionTextFr: string;
  selectedOptionText: string | null;
  selectedOptionTextEn?: string | null;
  selectedOptionTextAr?: string | null;
  selectedOptionTextNl?: string | null;
  selectedOptionTextFr?: string | null;
  correctOptionText: string | null;
  correctOptionTextEn?: string | null;
  correctOptionTextAr?: string | null;
  correctOptionTextNl?: string | null;
  correctOptionTextFr?: string | null;
  explanationEn?: string | null;
  explanationAr?: string | null;
  explanationNl?: string | null;
  explanationFr?: string | null;
  categoryName: string;
  categoryNameEn?: string | null;
  categoryNameAr?: string | null;
  categoryNameNl?: string | null;
  categoryNameFr?: string | null;
  categoryCode: string;
  contentImageUrl?: string;
  isCorrect: boolean;
  wasTimeout?: boolean;
  difficulty?: "EASY" | "MEDIUM" | "HARD" | null;
}

type ExamResultViewData = Omit<ExamResults, "examId" | "userId" | "completedAt" | "pointsToPass" | "weakCategories">;

export function ExamResultView({ results, retryHref = "/exam", showAnalytics = true, practiceMode = false, onRetry, defaultShowReview = false }: {
  results: ExamResultViewData;
  retryHref?: string;
  showAnalytics?: boolean;
  practiceMode?: boolean;
  onRetry?: () => void;
  defaultShowReview?: boolean;
}) {
  // The score comes first, whether the result opened a new route or replaced the questions.
  useScrollToTop();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const isRTL = language === "ar";

  const localize = (
    en?: string | null,
    ar?: string | null,
    nl?: string | null,
    fr?: string | null,
  ): string => {
    return localizeExamText(language, { en, ar, nl, fr });
  };

  const [showReview, setShowReview] = useState(defaultShowReview);
  const [reviewFilter, setReviewFilter] = useState<"all" | "wrong" | "correct">(
    "wrong",
  );
  const reviewSectionRef = useRef<HTMLElement>(null);
  const firstReviewQuestionRef = useRef<HTMLDivElement>(null);
  const pendingReviewNavigationRef = useRef(false);

  const focusFirstReviewQuestion = useCallback(() => {
    const destination =
      firstReviewQuestionRef.current ?? reviewSectionRef.current;
    if (!destination) return;

    destination.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    destination.focus({ preventScroll: true });
  }, []);

  const handleReviewNavigation = () => {
    if (showReview && reviewFilter === "all") {
      focusFirstReviewQuestion();
      return;
    }

    pendingReviewNavigationRef.current = true;
    setReviewFilter("all");
    setShowReview(true);
  };

  useEffect(() => {
    if (!showReview || !pendingReviewNavigationRef.current) return;

    focusFirstReviewQuestion();
    pendingReviewNavigationRef.current = false;
  }, [focusFirstReviewQuestion, reviewFilter, showReview]);

  const safeScore = Number.isFinite(results.correctAnswers)
    ? results.correctAnswers
    : 0;
  const safeTotalQuestions = Number.isFinite(results.totalQuestions)
    ? results.totalQuestions
    : 50;
  const scorePercent = Math.round(
    Number.isFinite(results.scorePercentage) ? results.scorePercentage : 0,
  );
  const passingScore = results.passingScore ?? results.passingThreshold ?? 41;
  const answeredCount = Number.isFinite(results.answeredCount)
    ? results.answeredCount
    : 0;
  const unansweredCount = Number.isFinite(results.unansweredCount)
    ? results.unansweredCount
    : 0;
  const totalTime = formatExamDuration(results.timeTakenSeconds);
  const averagePerQuestion = formatExamDuration(
    results.averageTimePerQuestion,
  );

  const allAnswers: ReviewAnswer[] =
    results.allAnswers && results.allAnswers.length > 0
      ? results.allAnswers
      : (results.incorrectQuestions ?? []).map((question) => ({
          questionId: question.questionId,
          questionTextEn: question.questionTextEn,
          questionTextAr: question.questionTextAr,
          questionTextNl: question.questionTextNl,
          questionTextFr: question.questionTextFr,
          selectedOptionText: question.selectedOptionText,
          selectedOptionTextEn: question.selectedOptionTextEn,
          selectedOptionTextAr: question.selectedOptionTextAr,
          selectedOptionTextNl: question.selectedOptionTextNl,
          selectedOptionTextFr: question.selectedOptionTextFr,
          correctOptionText: question.correctOptionText,
          correctOptionTextEn: question.correctOptionTextEn,
          correctOptionTextAr: question.correctOptionTextAr,
          correctOptionTextNl: question.correctOptionTextNl,
          correctOptionTextFr: question.correctOptionTextFr,
          explanationEn: question.explanationEn,
          explanationAr: question.explanationAr,
          explanationNl: question.explanationNl,
          explanationFr: question.explanationFr,
          categoryName: question.categoryName,
          categoryNameEn: question.categoryNameEn,
          categoryNameAr: question.categoryNameAr,
          categoryNameNl: question.categoryNameNl,
          categoryNameFr: question.categoryNameFr,
          categoryCode: question.categoryCode,
          contentImageUrl: question.contentImageUrl,
          isCorrect: false,
          wasTimeout: false,
        }));

  const filteredAnswers = allAnswers.filter((answer) => {
    if (reviewFilter === "correct") return answer.isCorrect;
    if (reviewFilter === "wrong")
      return !answer.isCorrect && !answer.wasTimeout;
    return true;
  });

  const localizedCategoryBreakdown = (results.categoryBreakdown ?? []).map(
    (category) => ({
      ...category,
      displayName: localize(
        category.categoryNameEn,
        category.categoryNameAr,
        category.categoryNameNl,
        category.categoryNameFr,
      ),
    }),
  );
  const firstName =
    user?.firstName?.trim() ||
    user?.fullName?.trim().split(/\s+/)[0] ||
    "";
  const passedSubtitle = firstName
    ? t("exam.results_passed_subtitle_named", { firstName })
    : t("exam.results_passed_subtitle");

  return (
    <div
      dir={isRTL ? "rtl" : "ltr"}
      className="relative min-h-screen bg-background pb-8"
    >
      <div className="container relative mx-auto max-w-5xl space-y-4 px-4 py-6">
        <PageHeroSurface
          className={cn(
            results.passed ? "border-green-200" : "border-red-200/70",
          )}
        >
          <div className="grid min-w-0 gap-5 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-center">
            <div className="text-center lg:text-start">
              <div
                className={cn(
                  "mx-auto flex h-24 w-24 items-center justify-center rounded-3xl border shadow-sm sm:h-28 sm:w-28 lg:aspect-square lg:h-auto lg:w-full lg:max-w-[160px] lg:rounded-3xl",
                  results.passed
                    ? "border-green-200 bg-green-50"
                    : "border-red-200 bg-red-50",
                )}
              >
                {results.passed ? (
                  <CheckCircle2 className="h-10 w-10 text-green-600 sm:h-12 sm:w-12 lg:h-14 lg:w-14" />
                ) : (
                  <XCircle className="h-10 w-10 text-red-500 sm:h-12 sm:w-12 lg:h-14 lg:w-14" />
                )}
              </div>
            </div>

            <div className="min-w-0 space-y-4">
              <div className="flex min-w-0 flex-col items-center gap-4 text-center lg:flex-row lg:items-center lg:justify-between lg:text-start">
                <div className="min-w-0 space-y-2">
                  <PageHeroTitle>{t(practiceMode ? "sign_quiz.practice.result_heading" : "exam.results_score_label")}</PageHeroTitle>
                  <p
                    className={cn(
                      "text-lg font-semibold sm:text-xl",
                      results.passed ? "text-green-700" : "text-red-700",
                    )}
                  >
                    {results.passed
                      ? t("exam.results_passed_title")
                      : t("exam.results_failed_title")}
                  </p>
                  <p className="mx-auto max-w-xl text-sm leading-6 text-muted-foreground lg:mx-0">
                    {practiceMode ? t("sign_quiz.practice.result_description") : results.passed ? passedSubtitle : t("exam.results_failed_subtitle")}
                  </p>
                </div>

                <div className="flex w-full max-w-[220px] shrink-0 items-center justify-center gap-3 rounded-2xl border border-border/60 bg-background/80 px-4 py-3 shadow-sm lg:w-auto">
                  {results.passed ? (
                    <Trophy className="h-8 w-8 text-green-500" />
                  ) : (
                    <ClipboardList className="h-8 w-8 text-primary" />
                  )}
                  <div className="text-center lg:text-end">
                    <div
                      className={cn(
                        "text-4xl font-semibold tabular-nums leading-none md:text-5xl",
                        results.passed ? "text-green-600" : "text-foreground",
                      )}
                    >
                      {scorePercent}%
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {results.correctAnswers}/{results.totalQuestions}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-border/60 bg-background/80 p-4 shadow-sm">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold text-foreground">
                    {t("practice_exam.score_pass_threshold").replace(
                      "{n}",
                      String(passingScore),
                    ).replace("{total}", String(safeTotalQuestions))}
                  </span>
                  <span
                    className={cn(
                      "font-semibold",
                      results.passed ? "text-green-600" : "text-red-600",
                    )}
                  >
                    {results.passed ? t("exam.passed") : t("exam.failed")}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-muted/70">
                  <div
                    className={cn(
                      "h-full rounded-full transition-[width] duration-700",
                      results.passed ? "bg-green-500" : "bg-red-400",
                    )}
                    style={{ width: `${scorePercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {safeScore}/{safeTotalQuestions}
                  </span>
                  <span>
                    {passingScore}/{safeTotalQuestions}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  {
                    icon: <CheckCircle2 className="h-4 w-4 text-green-500" />,
                    label: t("practice_exam.score_correct"),
                    value: results.correctAnswers,
                    tone: "text-green-600",
                  },
                  {
                    icon: <XCircle className="h-4 w-4 text-destructive" />,
                    label: t("practice_exam.score_wrong"),
                    value: results.wrongAnswers,
                    tone: "text-red-500",
                  },
                  {
                    icon: <Clock className="h-4 w-4 text-orange-500" />,
                    label: t(practiceMode ? "exam.unanswered" : "practice_exam.score_timeout"),
                    value: unansweredCount,
                    tone: "text-orange-500",
                  },
                ].map((stat) => (
                  <PageMetricCard
                    key={stat.label}
                    icon={stat.icon}
                    label={stat.label}
                    value={String(stat.value)}
                    tone={
                      stat.tone === "text-green-600"
                        ? "success"
                        : stat.tone === "text-red-500"
                          ? "danger"
                          : "warning"
                    }
                    mobileStacked
                  />
                ))}
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                {onRetry ? (
                  <Button className="h-11 w-full rounded-xl font-semibold" onClick={onRetry}>
                    <RotateCcw className="me-2 h-4 w-4" />
                    {t("practice.retry")}
                  </Button>
                ) : (
<Button className="h-11 w-full rounded-xl font-semibold" asChild>
                  <Link href={retryHref}>
                    <RotateCcw className="me-2 h-4 w-4" />
                    {t("exam.results_take_another")}
                  </Link>
                </Button>
                )}
                <Button
                  variant="secondary"
                  className="h-11 w-full rounded-xl font-medium"
                  data-testid="show-exam-answer-review"
                  aria-controls="exam-answer-review"
                  onClick={handleReviewNavigation}
                >
                  {t("exam.results_toggle_review")}
                </Button>
                <Button
                  variant="outline"
                  className="h-11 w-full rounded-xl font-medium"
                  asChild
                >
                  <Link href="/dashboard">
                    {isRTL ? (
                      <ArrowRight className="me-2 h-4 w-4" />
                    ) : (
                      <ArrowLeft className="me-2 h-4 w-4" />
                    )}
                    {t("exam.results_back_dashboard")}
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </PageHeroSurface>

        {showAnalytics && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
          <section className="overflow-hidden rounded-2xl border border-border/60 bg-card/85 shadow-sm">
            <div className="flex items-center gap-3 border-b border-border/40 px-5 py-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/15">
                <BarChart2 className="h-4 w-4 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  {t("exam.results_category_title")}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {t("exam.results_category_desc")}
                </p>
              </div>
            </div>

            <div className="space-y-4 px-5 py-5">
              {localizedCategoryBreakdown.length > 0 ? (
                localizedCategoryBreakdown.map((category) => {
                  const barTone =
                    category.accuracyPercentage >= 80
                      ? "bg-green-500"
                      : category.accuracyPercentage >= 60
                        ? "bg-orange-500"
                        : "bg-red-500";

                  return (
                    <div key={category.categoryCode} className="space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="break-words text-sm font-semibold text-foreground">
                            {category.displayName}
                          </p>
                        </div>
                        <div
                          dir="ltr"
                          className="inline-flex items-center gap-1.5 text-end text-xs font-semibold tabular-nums text-muted-foreground"
                        >
                          <span>
                            {category.correctAnswers}/{category.totalQuestions}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {Math.round(category.accuracyPercentage)}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2.5 rounded-full bg-muted/70">
                        <div
                          className={cn("h-full rounded-full", barTone)}
                          style={{ width: `${category.accuracyPercentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-muted-foreground">
                  {t("exam.results_no_answers")}
                </p>
              )}

              {!results.passed && (
                <Button variant="outline" className="w-full rounded-xl" asChild>
                  <Link href="/dashboard?section=weak-areas">
                    <Lightbulb className="me-2 h-4 w-4" />
                    {t("exam.results_study_weak_areas")}
                  </Link>
                </Button>
              )}
            </div>
          </section>

          <aside className="space-y-4">
            <section className="overflow-hidden rounded-2xl border border-border/60 bg-card/85 shadow-sm">
              <div className="flex items-center gap-3 border-b border-border/40 px-5 py-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/15">
                  <Timer className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    {t("exam.results_time_title")}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {t("exam.results_time_desc")}
                  </p>
                </div>
              </div>

              <div className="space-y-3 px-5 py-5">
                {[
                  {
                    icon: <Clock className="h-4 w-4 text-primary" />,
                    label: t("exam.results_total_time"),
                    value: totalTime ?? t("common.not_available"),
                  },
                  {
                    icon: <Timer className="h-4 w-4 text-primary" />,
                    label: t("exam.results_average_time"),
                    value: averagePerQuestion ?? t("common.not_available"),
                  },
                  {
                    icon: <ClipboardList className="h-4 w-4 text-green-500" />,
                    label: t("exam.answered"),
                    value: `${answeredCount}/${safeTotalQuestions}`,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-border/50 bg-background/80 px-4 py-3"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3 text-sm font-semibold text-foreground">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/15 [&>svg]:h-4 [&>svg]:w-4">
                        {item.icon}
                      </div>
                      {item.label}
                    </div>
                    <span className="text-sm font-semibold text-foreground">
                      {item.value}
                    </span>
                  </div>
                ))}

                <Button variant="outline" className="w-full rounded-xl" asChild>
                  <Link href="/dashboard?section=error-patterns">
                    <AlertTriangle className="me-2 h-4 w-4" />
                    {t("exam.results_view_error_patterns")}
                  </Link>
                </Button>
              </div>
            </section>
          </aside>
        </div>
        )}

        <section
          ref={reviewSectionRef}
          id="exam-answer-review"
          tabIndex={-1}
          aria-labelledby="exam-answer-review-title"
          className="scroll-mt-24 overflow-hidden rounded-2xl border border-border/60 bg-card/85 shadow-sm outline-none"
        >
          <button
            type="button"
            aria-expanded={showReview}
            aria-controls="exam-answer-review-content"
            className="flex w-full items-center justify-between px-5 py-4 text-start transition-colors hover:bg-muted/20"
            onClick={() => setShowReview((current) => !current)}
          >
            <span
              id="exam-answer-review-title"
              className="text-base font-semibold text-foreground"
            >
              {t("practice_exam.review_title")}
            </span>
            {showReview ? (
              <ChevronUp className="h-5 w-5 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-5 w-5 text-muted-foreground" />
            )}
          </button>

          {showReview && (
            <div
              id="exam-answer-review-content"
              className="space-y-4 border-t border-border/40 px-5 pb-5 pt-4"
            >
              <div className="flex flex-wrap gap-2">
                {(["all", "wrong", "correct"] as const).map((filterValue) => (
                  <button
                    key={filterValue}
                    onClick={() => setReviewFilter(filterValue)}
                    className={cn(
                      "rounded-md border px-3.5 py-1.5 text-xs font-medium transition-colors",
                      reviewFilter === filterValue
                        ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "border-border/50 text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {t(`practice_exam.filter_${filterValue}`)}
                  </button>
                ))}
              </div>

              {filteredAnswers.length > 0 ? (
                <div className="space-y-3">
                  {filteredAnswers.map((answer, index) => (
                    <div
                      key={answer.questionId}
                      ref={index === 0 ? firstReviewQuestionRef : undefined}
                      data-testid={
                        index === 0
                          ? "result-review-first-question"
                          : undefined
                      }
                      tabIndex={index === 0 ? -1 : undefined}
                      className="scroll-mt-24 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2"
                    >
                      <ExamReviewCard
                        answer={answer}
                        index={index + 1}
                        language={language}
                        localize={localize}
                        t={t}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-border/50 bg-background/70 px-5 py-8 text-center">
                  <p className="text-sm font-medium text-muted-foreground">
                    {t("exam.results_no_answers")}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function ExamReviewCard({
  answer,
  index,
  language,
  localize,
  t,
}: {
  answer: ReviewAnswer;
  index: number;
  language: "en" | "ar" | "nl" | "fr";
  localize: (
    en?: string | null,
    ar?: string | null,
    nl?: string | null,
    fr?: string | null,
  ) => string;
  t: (key: string) => string;
}) {

  const localizeRequiredReviewText = (
    en?: string | null,
    ar?: string | null,
    nl?: string | null,
    fr?: string | null,
  ): string => {
    const requested = { en, ar, nl, fr }[language];
    return typeof requested === "string" ? requested.trim() : "";
  };

  const questionText = localize(
    answer.questionTextEn,
    answer.questionTextAr,
    answer.questionTextNl,
    answer.questionTextFr,
  );
  const selectedOptionText = localizeRequiredReviewText(
    answer.selectedOptionTextEn ?? answer.selectedOptionText,
    answer.selectedOptionTextAr,
    answer.selectedOptionTextNl,
    answer.selectedOptionTextFr,
  );
  const correctOptionText = localizeRequiredReviewText(
    answer.correctOptionTextEn ?? answer.correctOptionText,
    answer.correctOptionTextAr,
    answer.correctOptionTextNl,
    answer.correctOptionTextFr,
  );
  const categoryName = localize(
    answer.categoryNameEn ?? answer.categoryName,
    answer.categoryNameAr,
    answer.categoryNameNl,
    answer.categoryNameFr,
  );
  const explanation = localizeExamExplanation(
    language,
    {
      en: answer.explanationEn,
      ar: answer.explanationAr,
      nl: answer.explanationNl,
      fr: answer.explanationFr,
    },
    t("practice_exam.review_explanation_unavailable"),
  );

  const contentImageUrl =
    resolveRijviaMediaUrl(
      answer.contentImageUrl,
    );

  const statusConfig = answer.wasTimeout
    ? {
        icon: <TimerOff className="h-4 w-4 text-amber-600" />,
        accent: "bg-amber-500",
        card: "border-amber-200/70 bg-card/90",
        badge: "border-amber-200 bg-amber-100 text-amber-800",
        label: t("practice_exam.score_timeout"),
      }
    : answer.isCorrect
      ? {
          icon: <CheckCircle2 className="h-4 w-4 text-green-600" />,
          accent: "bg-green-500",
          card: "border-green-200/60 bg-card/90",
          badge: "border-green-200 bg-green-100 text-green-700",
          label: t("practice_exam.filter_correct"),
        }
      : {
          icon: <XCircle className="h-4 w-4 text-red-500" />,
          accent: "bg-red-500",
          card: "border-red-200/60 bg-card/90",
          badge: "border-red-200 bg-red-100 text-red-700",
          label: t("practice_exam.filter_wrong"),
        };

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border",
        statusConfig.card,
      )}
    >
      <div className={cn("absolute inset-y-0 start-0 w-1", statusConfig.accent)} />

      <div className="space-y-4 p-4 ps-5 sm:p-5 sm:ps-6">
        <div
          data-testid="result-review-header"
          className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
        >
          <div
            data-testid="result-review-question-category"
            className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1"
          >
            <span className="shrink-0 text-xs font-semibold text-foreground/70">
              {t("exam.question")} {index}
            </span>
            <span className="min-w-0 max-w-full break-words text-xs font-medium text-muted-foreground">
              {categoryName}
            </span>
            {answer.difficulty ? (
              <span className="shrink-0 text-xs font-medium text-muted-foreground before:me-2 before:content-['·']">
                {t(
                  `practice_exam.difficulty_${answer.difficulty.toLowerCase()}`,
                )}
              </span>
            ) : null}
          </div>
          <span
            data-testid="result-review-status"
            className={cn(
              "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold sm:justify-self-end",
              statusConfig.badge,
            )}
          >
            {statusConfig.icon}
            {statusConfig.label}
          </span>
        </div>

        {contentImageUrl && (
          <ExamQuestionImageFrame variant="wide">
            <Image
              src={contentImageUrl}
              alt={questionText || t("practice.question_image_alt")}
              fill
              sizes="(max-width: 640px) 100vw, 520px"
              className="object-contain"
              unoptimized
            />
          </ExamQuestionImageFrame>
        )}

        <p className="mx-auto w-full max-w-3xl break-words text-start text-base font-semibold leading-7 text-foreground">
          {questionText}
        </p>

        <div className="grid min-w-0 grid-cols-1 gap-2.5">
          <ResultAnswerBlock
            label={t("exam.your_answer")}
            tone={
              answer.wasTimeout
                ? "neutral"
                : answer.isCorrect
                  ? "correct"
                  : "incorrect"
            }
            className={cn(
              "text-foreground shadow-none",
              answer.wasTimeout
                ? "border-amber-200/70 bg-amber-50/30 dark:border-amber-900/60 dark:bg-amber-950/15"
                : answer.isCorrect
                  ? "border-green-200/70 bg-green-50/35 dark:border-green-900/60 dark:bg-green-950/15"
                  : "border-red-200/70 bg-red-50/35 dark:border-red-900/60 dark:bg-red-950/15",
            )}
          >
            {answer.wasTimeout
              ? t("practice_exam.score_timeout")
              : selectedOptionText || t("common.not_available")}
          </ResultAnswerBlock>

          {!answer.isCorrect && (
            <ResultAnswerBlock
              label={t("exam.correct_answer")}
              tone="correct"
              className="border-green-200/70 bg-green-50/35 text-foreground shadow-none dark:border-green-900/60 dark:bg-green-950/15"
            >
              {correctOptionText || t("common.not_available")}
            </ResultAnswerBlock>
          )}

            <ResultAnswerBlock
              label={t("practice_exam.review_explanation")}
              tone="neutral"
              className="border-primary/15 bg-primary/[0.025] text-foreground shadow-none dark:border-primary/20 dark:bg-primary/[0.05]"
            >
              {explanation}
            </ResultAnswerBlock>
        </div>

      </div>
    </div>
  );
}
