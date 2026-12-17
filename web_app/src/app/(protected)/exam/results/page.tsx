"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "@/components/localized-link";
import { ExamQuestionImageFrame } from "@/components/exam/exam-question-image-frame";
import { SignImage } from "@/components/traffic-signs/sign-image";
import { ResultAnswerBlock } from "@/components/results/result-review";
import { SignExamResultView } from "@/components/results/sign-exam-result-view";
import { RandomExamResultView } from "@/components/results/random-exam-result-view";
import { useLanguage } from "@/contexts/language-context";
import { useAuth } from "@/contexts/auth-context";
import apiClient, { isServiceUnavailable, logApiError } from "@/lib/api";
import { ServiceUnavailableBanner } from "@/components/ui/service-unavailable-banner";
import {
  localizeExamExplanation,
  localizeExamText,
} from "@/lib/exam-results-presentation";
import { Button } from "@/components/ui/button";
import {
  PageHeroDescription,
  PageHeroSurface,
  PageHeroTitle,
} from "@/components/ui/page-surface";
import { cn } from "@/lib/utils";
import {
  getRandomPracticeHistory,
  getRandomPracticeResult,
  getSignExamHistory,
  getSignExamResultById,
  type SignRandomPracticeHistoryResponse,
  type SignRandomPracticeResult,
  type SignExamHistoryResponse,
  type SignExamHistoryItem,
  type SignExamResult,
} from "@/services/signQuizService";
import {
  Trophy,
  XCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  RefreshCw,
  CheckCircle2,
  Loader2,
  Shuffle,
  Shield,
  TimerOff,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────

interface ExamHistoryItem {
  examId: number;
  startedAt: string;
  completedAt: string | null;
  status: "COMPLETED" | "IN_PROGRESS" | "ABANDONED" | "EXPIRED";
  scorePercentage: number;
  totalQuestions: number;
  correctAnswers: number;
  passed: boolean;
}

interface ExamHistoryResponse {
  totalExams: number;
  exams: ExamHistoryItem[];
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

interface CategoryBreakdown {
  categoryCode: string;
  categoryNameEn: string;
  categoryNameAr?: string | null;
  categoryNameNl?: string | null;
  categoryNameFr?: string | null;
  totalQuestions: number;
  correctAnswers: number;
  accuracyPercentage: number;
}

interface ExamDetail {
  allAnswers: AllAnsweredQuestion[];
  categoryBreakdown: CategoryBreakdown[];
}

type StoredSignExamResult = SignExamResult;

// ─── Component ───────────────────────────────────────────

export function ExamResultsPageContent() {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const highlightedRandomSessionId = Number.parseInt(
    searchParams.get("randomSignExamId") ?? "",
    10,
  );
  const hasSelectedRandomResult =
    Number.isFinite(highlightedRandomSessionId) && highlightedRandomSessionId > 0;
  const highlightedSignResultId = Number.parseInt(
    searchParams.get("signExamResultId") ?? "",
    10,
  );

  const hasSelectedSignResult = Number.isFinite(highlightedSignResultId) && highlightedSignResultId > 0;

  const [data, setData] = useState<ExamHistoryResponse | null>(null);
  const [randomHistory, setRandomHistory] =
    useState<SignRandomPracticeHistoryResponse | null>(null);
  const [signExamHistory, setSignExamHistory] =
    useState<SignExamHistoryResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [serviceDown, setServiceDown] = useState(false);

  // Accordion state
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [detailsCache, setDetailsCache] = useState<Record<number, ExamDetail>>(
    {},
  );
  const [loadingDetailId, setLoadingDetailId] = useState<number | null>(null);
  const [expandedRandomId, setExpandedRandomId] = useState<number | null>(null);
  const [randomDetailsCache, setRandomDetailsCache] = useState<
    Record<number, SignRandomPracticeResult>
  >({});
  const [loadingRandomDetailId, setLoadingRandomDetailId] = useState<
    number | null
  >(null);
  const [expandedSignResultId, setExpandedSignResultId] = useState<
    number | null
  >(null);
  const [signDetailsCache, setSignDetailsCache] = useState<
    Record<number, StoredSignExamResult>
  >({});
  const [loadingSignDetailId, setLoadingSignDetailId] = useState<number | null>(
    null,
  );

  const fetchHistory = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    setError(null);
    try {
      if (hasSelectedRandomResult) {
        const result = await getRandomPracticeResult(highlightedRandomSessionId);
        setData({ totalExams: 0, exams: [] });
        setRandomHistory({ totalSessions: 1, sessions: [result] });
        setSignExamHistory({ totalResults: 0, results: [] });
        setRandomDetailsCache((prev) => ({ ...prev, [result.sessionId]: result }));
        setExpandedRandomId(result.sessionId);
        return;
      }
      if (hasSelectedSignResult) {
        const result = await getSignExamResultById(highlightedSignResultId);
        if (result.resultId != null && result.resultId !== highlightedSignResultId) {
          throw new Error("Unexpected sign exam result ID");
        }
        const resultId = highlightedSignResultId;
        setData({ totalExams: 0, exams: [] });
        setRandomHistory({ totalSessions: 0, sessions: [] });
        setSignExamHistory({ totalResults: 1, results: [{ ...result, resultId, totalQuestions: result.totalLinked }] });
        setSignDetailsCache((prev) => ({ ...prev, [resultId]: result }));
        setExpandedSignResultId(resultId);
        return;
      }
      const [theoryHistory, mixedSignHistory, signHistory] = await Promise.all([
        apiClient.get<ExamHistoryResponse>("/exams/simulations/history"),
        getRandomPracticeHistory(),
        getSignExamHistory(),
      ]);
      setData(theoryHistory.data);
      setRandomHistory(mixedSignHistory);
      setSignExamHistory(signHistory);
    } catch (err) {
      if (isServiceUnavailable(err)) {
        setServiceDown(true);
        return;
      }
      logApiError("ExamResultsPage", err);
      setError(t("common.load_error"));
    } finally {
      setIsLoading(false);
    }
  }, [user, t, hasSelectedRandomResult, highlightedRandomSessionId, hasSelectedSignResult, highlightedSignResultId]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // ── Toggle accordion for an exam card ──
  const toggleExpand = useCallback(
    async (examId: number) => {
      if (expandedId === examId) {
        setExpandedId(null);
        return;
      }
      setExpandedId(examId);
      if (detailsCache[examId]) return; // already fetched

      setLoadingDetailId(examId);
      try {
        const res = await apiClient.get<ExamDetail>(
          `/exams/simulations/${examId}/results`,
        );
        setDetailsCache((prev) => ({ ...prev, [examId]: res.data }));
      } catch (err) {
        logApiError("ExamDetail", err);
      } finally {
        setLoadingDetailId(null);
      }
    },
    [expandedId, detailsCache],
  );

  const toggleExpandRandom = useCallback(
    async (sessionId: number) => {
      if (expandedRandomId === sessionId) {
        setExpandedRandomId(null);
        return;
      }

      setExpandedRandomId(sessionId);
      if (randomDetailsCache[sessionId]) return;

      setLoadingRandomDetailId(sessionId);
      try {
        const result = await getRandomPracticeResult(sessionId);
        setRandomDetailsCache((prev) => ({ ...prev, [sessionId]: result }));
      } catch (err) {
        logApiError("RandomSignExamDetail", err);
      } finally {
        setLoadingRandomDetailId(null);
      }
    },
    [expandedRandomId, randomDetailsCache],
  );

  const toggleExpandSign = useCallback(
    async (resultId: number) => {
      if (expandedSignResultId === resultId) {
        setExpandedSignResultId(null);
        return;
      }

      setExpandedSignResultId(resultId);
      if (signDetailsCache[resultId]) return;

      setLoadingSignDetailId(resultId);
      try {
        const result = await getSignExamResultById(resultId);
        setSignDetailsCache((prev) => ({ ...prev, [resultId]: result }));
      } catch (err) {
        logApiError("SignExamDetail", err);
      } finally {
        setLoadingSignDetailId(null);
      }
    },
    [expandedSignResultId, signDetailsCache],
  );

  // ── Resolve question text for active language ──
  function getQuestionText(q: AllAnsweredQuestion): string {
    return localizeExamText(language, {
      en: q.questionTextEn,
      ar: q.questionTextAr,
      nl: q.questionTextNl,
      fr: q.questionTextFr,
    });
  }

  function getStoredSignQuestionText(
    q: StoredSignExamResult["questionResults"][number],
  ): string {
    if (language === "ar" && q.questionAr) return q.questionAr;
    if (language === "nl" && q.questionNl) return q.questionNl;
    if (language === "fr" && q.questionFr) return q.questionFr;
    return q.questionEn ?? "";
  }

  function getStoredSignName(
    item: Pick<
      SignExamHistoryItem,
      "nameAr" | "nameNl" | "nameFr" | "nameEn" | "signCode"
    >,
  ): string {
    if (language === "ar" && item.nameAr) return item.nameAr;
    if (language === "nl" && item.nameNl) return item.nameNl;
    if (language === "fr" && item.nameFr) return item.nameFr;
    return item.nameEn ?? item.signCode;
  }

  // ── Format date by active language ──
  function formatDate(iso: string | null): string {
    if (!iso) return "—";
    return new Date(iso).toLocaleDateString(
      language === "ar"
        ? "ar-SA-u-ca-gregory-nu-latn"
        : language === "nl"
          ? "nl-BE"
          : language === "fr"
            ? "fr-BE"
            : "en-GB",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        calendar: "gregory",
        numberingSystem: "latn",
      },
    );
  }

  useEffect(() => {
    if (
      !Number.isFinite(highlightedRandomSessionId) ||
      highlightedRandomSessionId <= 0
    ) {
      return;
    }
    if (
      !randomHistory?.sessions.some(
        (session) => session.sessionId === highlightedRandomSessionId,
      )
    ) {
      return;
    }
    if (expandedRandomId === highlightedRandomSessionId) {
      return;
    }
    void toggleExpandRandom(highlightedRandomSessionId);
  }, [
    expandedRandomId,
    highlightedRandomSessionId,
    randomHistory,
    toggleExpandRandom,
  ]);


  // A just-finished mixed exam opens on the shared result screen, not in the history list.
  if (hasSelectedRandomResult && !isLoading && !error && !serviceDown) {
    const selectedResult = randomDetailsCache[highlightedRandomSessionId];
    if (selectedResult?.status === "COMPLETED") {
      return (
        <div data-testid="mixed-sign-exam-result-card">
          <RandomExamResultView key={highlightedRandomSessionId} result={selectedResult} />
        </div>
      );
    }
  }

  if (hasSelectedSignResult && !hasSelectedRandomResult && !isLoading && !error && !serviceDown) {
    const selectedResult = signDetailsCache[highlightedSignResultId];
    if (selectedResult && signExamHistory?.results.some((item) => item.resultId === highlightedSignResultId)) {
      return <SignExamResultView key={highlightedSignResultId} result={selectedResult} />;
    }
  }

  return (
    <div className="space-y-6">
      {serviceDown && <ServiceUnavailableBanner />}

      {/* ── Header ── */}
      <PageHeroSurface>
        <div className="flex min-w-0 items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div className="min-w-0 space-y-1">
            <PageHeroTitle>
              {t(
                hasSelectedRandomResult
                  ? "sign_practice.history_title"
                  : hasSelectedSignResult
                    ? "sign_quiz.exam.result_heading"
                    : "user_sidebar.exam_history_title",
              )}
            </PageHeroTitle>
            {!hasSelectedRandomResult && !hasSelectedSignResult && (
              <PageHeroDescription>
                {t("user_sidebar.exam_history_subtitle")}
              </PageHeroDescription>
            )}
          </div>
        </div>
      </PageHeroSurface>

      {/* ── Loading ── */}
      {isLoading && (
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-muted/60 animate-pulse"
            />
          ))}
        </div>
      )}

      {/* ── Error ── */}
      {!isLoading && error && (
        <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-center space-y-3">
          <p className="text-sm text-destructive font-medium">{error}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchHistory}
            className="gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            {t("common.retry")}
          </Button>
        </div>
      )}

      {/* ── Empty state ── */}
      {!isLoading &&
        !error &&
        data &&
        randomHistory &&
        signExamHistory &&
        data.exams.length === 0 &&
        randomHistory.sessions.length === 0 &&
        signExamHistory.results.length === 0 && (
          <div className="rounded-2xl border border-border bg-muted/30 p-10 text-center space-y-3">
            <ClipboardList className="w-10 h-10 text-muted-foreground mx-auto" />
            <p className="font-semibold text-foreground">
              {t("user_sidebar.exam_no_results")}
            </p>
            <p className="text-sm text-muted-foreground">
              {t("user_sidebar.exam_no_results_hint")}
            </p>
            <Button
              asChild
              className="mt-2 h-auto min-h-9 max-w-full whitespace-normal rounded-xl py-2 text-center"
            >
              <Link href="/exam">{t("user_sidebar.take_first_exam")}</Link>
            </Button>
          </div>
        )}

      {/* ── Results list ── */}
      {!hasSelectedSignResult && !isLoading && !error && data && data.exams.length > 0 && (
        <div className="space-y-6">
          {/* Summary stats */}
          {(() => {
            // Abandoned, expired and open attempts stay in the list below but are
            // not completed exams, as on the dashboard and profile.
            const completed = data.exams.filter((e) => e.status === "COMPLETED");
            const passedCount = completed.filter((e) => e.passed).length;
            const passRate =
              completed.length > 0
                ? `${Math.round((passedCount / completed.length) * 100)}%`
                : "—";
            return (
              <div className="grid min-w-0 grid-cols-3 overflow-hidden rounded-xl border border-border/70 bg-card divide-x divide-border/60 rtl:divide-x-reverse">
                <div className="min-w-0 space-y-1 p-4 text-center">
                  <p className="text-xl font-bold text-foreground">
                    {completed.length}
                  </p>
                  <p className="text-xs font-medium leading-4 text-muted-foreground [overflow-wrap:anywhere]">
                    {t("user_sidebar.exam_total_taken")}
                  </p>
                </div>
                <div className="min-w-0 space-y-1 p-4 text-center">
                  <p className="text-xl font-bold text-green-700">
                    {passedCount}
                  </p>
                  <p className="text-xs font-medium leading-4 text-green-700 [overflow-wrap:anywhere]">
                    {t("dashboard.result_passed")}
                  </p>
                </div>
                <div className="min-w-0 space-y-1 p-4 text-center">
                  <p className="text-xl font-bold text-foreground">
                    {passRate}
                  </p>
                  <p className="text-xs font-medium leading-4 text-muted-foreground [overflow-wrap:anywhere]">
                    {t("progress.pass_rate")}
                  </p>
                </div>
              </div>
            );
          })()}

          {/* Exam list */}
          <div className="space-y-3">
            {data.exams.map((exam, index) => {
              const isCompleted = exam.status === "COMPLETED";
              const pct = Math.round(exam.scorePercentage ?? 0);
              const isPassed = isCompleted && exam.passed;
              const isFailed = isCompleted && !exam.passed;
              const isExpanded = expandedId === exam.examId;
              const detail = detailsCache[exam.examId];
              const isLoadingThis = loadingDetailId === exam.examId;

              return (
                <div
                  key={exam.examId}
                  data-testid="official-exam-result-card"
                  data-exam-result-kind="official"
                  className={cn(
                    "overflow-hidden rounded-xl border bg-card transition-colors duration-200",
                    isPassed ? "border-border/70" : "",
                    isFailed ? "border-border/70" : "",
                    !isCompleted ? "border-border/70" : "",
                    isExpanded ? "border-primary/25" : "",
                  )}
                >
                  {/* Accent top strip */}
                  <div
                    className={cn(
                      "hidden",
                      isPassed
                        ? "bg-green-500"
                        : "",
                      isFailed
                        ? "bg-red-500"
                        : "",
                      !isCompleted ? "bg-muted" : "",
                    )}
                  />

                  {/* Card header — clickable to expand */}
                  <div
                    data-testid="official-exam-result-header"
                    className={cn(
                      "flex min-w-0 items-center gap-2 px-4 py-4 text-start sm:gap-4",
                      isCompleted ? "cursor-pointer select-none" : "",
                    )}
                    onClick={() => isCompleted && toggleExpand(exam.examId)}
                  >
                    {/* Icon bubble */}
                    <div
                      data-testid="official-exam-result-icon"
                      data-result-part="icon"
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                        isPassed ? "bg-green-100 text-green-600" : "",
                        isFailed ? "bg-red-100 text-red-600" : "",
                        !isCompleted ? "bg-muted text-muted-foreground" : "",
                      )}
                    >
                      {isCompleted ? (
                        exam.passed ? (
                          <Trophy className="h-4 w-4" />
                        ) : (
                          <XCircle className="h-4 w-4" />
                        )
                      ) : (
                        <Clock className="h-4 w-4" />
                      )}
                    </div>

                    {/* Info */}
                    <div className="min-w-0 flex-1 space-y-2">
                      {/* Title row */}
                      <div className="flex min-w-0 max-w-full flex-row flex-wrap items-center gap-2">
                        <span
                          data-testid="official-exam-result-name"
                          data-result-part="name"
                          className="line-clamp-2 break-words text-base font-semibold text-foreground sm:line-clamp-1"
                        >
                          {t("user_sidebar.exam_number")} #
                          {data.totalExams - index}
                        </span>
                        {isCompleted ? (
                          <span
                            data-testid="official-exam-result-status"
                            data-result-part="status"
                            className={cn(
                              "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium",
                              isPassed
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700",
                            )}
                          >
                            {isPassed ? t("exam.passed") : t("exam.failed")}
                          </span>
                        ) : (
                          <span
                            data-testid="official-exam-result-status"
                            data-result-part="status"
                            className="inline-flex items-center rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground"
                          >
                            {exam.status === "ABANDONED"
                              ? t("dashboard.activity_status_abandoned")
                              : exam.status === "EXPIRED"
                                ? t("dashboard.activity_status_expired")
                                : exam.status === "IN_PROGRESS"
                                  ? t("dashboard.activity_status_in_progress")
                                  : exam.status}
                          </span>
                        )}
                      </div>

                      {/* Date */}
                      <p
                        data-testid="official-exam-result-date"
                        data-result-part="date"
                        data-calendar="gregory"
                        className="flex min-w-0 max-w-full items-center justify-start gap-1 break-words text-xs text-muted-foreground"
                      >
                        <Clock className="h-4 w-4 shrink-0 opacity-60" />
                        <span className="min-w-0 break-words">
                          {formatDate(exam.completedAt ?? exam.startedAt)}
                        </span>
                      </p>

                      {/* Score bar */}
                      {isCompleted && (
                        <div
                          data-testid="official-exam-result-progress"
                          data-result-part="progress"
                          className="w-full min-w-0 max-w-full space-y-1"
                        >
                          <div className="flex items-center justify-start text-xs">
                            <span className="text-muted-foreground">
                              {exam.correctAnswers}/{exam.totalQuestions}{" "}
                              {t("exam.correct_answers")}
                            </span>
                          </div>
                          <div className="h-1 rounded-full bg-muted overflow-hidden">
                            <div
                              className={cn(
                                "h-full rounded-full transition-[width] duration-500",
                                isPassed
                                  ? "bg-green-500"
                                  : "bg-red-500",
                              )}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Score badge */}
                    {isCompleted && (
                      <div
                        data-testid="official-exam-result-score"
                        data-result-part="score"
                        className={cn(
                          "flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl border text-base font-bold leading-none sm:h-12 sm:w-12 sm:text-lg",
                          isPassed
                            ? "bg-green-50 border-green-200 text-green-700"
                            : "bg-red-50 border-red-200 text-red-600",
                        )}
                      >
                        <span>{pct}</span>
                        <span className="mt-0.5 text-[11px] font-medium">%</span>
                      </div>
                    )}

                    {/* Expand/collapse chevron */}
                    {isCompleted &&
                      (isLoadingThis ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
                      ) : isExpanded ? (
                        <ChevronUp
                          data-testid="official-exam-result-chevron"
                          data-result-part="chevron"
                          className={cn(
                            "h-4 w-4 shrink-0",
                            isPassed ? "text-green-500" : "text-red-400",
                          )}
                        />
                      ) : (
                        <ChevronDown
                          data-testid="official-exam-result-chevron"
                          data-result-part="chevron"
                          className={cn(
                            "h-4 w-4 shrink-0",
                            isPassed ? "text-green-500" : "text-red-400",
                          )}
                        />
                      ))}
                  </div>

                  {/* ── Expandable question review ── */}
                  {isExpanded && (
                    <div
                      className={cn(
                        "border-t",
                        isPassed ? "border-green-100" : "border-red-100",
                      )}
                    >
                      {isLoadingThis || !detail ? (
                        <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground text-sm">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          {t("practice.loading")}
                        </div>
                      ) : (
                        <div className="p-5 space-y-4">
                          {/* Category breakdown pills */}
                          {detail.categoryBreakdown &&
                            detail.categoryBreakdown.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {detail.categoryBreakdown.map((cat) => (
                                  <span
                                    key={cat.categoryCode}
                                    className={cn(
                                      "inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md border",
                                      cat.accuracyPercentage >= 80
                                        ? "bg-green-50 border-green-200 text-green-700"
                                        : cat.accuracyPercentage >= 60
                                          ? "bg-amber-50 border-amber-200 text-amber-700"
                                          : "bg-red-50 border-red-200 text-red-700",
                                    )}
                                  >
                                    {localizeExamText(language, {
                                      en: cat.categoryNameEn,
                                      ar: cat.categoryNameAr,
                                      nl: cat.categoryNameNl,
                                      fr: cat.categoryNameFr,
                                    })}: {cat.correctAnswers}/{cat.totalQuestions}
                                  </span>
                                ))}
                              </div>
                            )}

                          {/* Question list */}
                          {detail.allAnswers && detail.allAnswers.length > 0 ? (
                            <div className="space-y-3">
                              {detail.allAnswers.map((q, qi) => {
                                const selectedOptionText = localizeExamText(
                                  language,
                                  {
                                    en:
                                      q.selectedOptionTextEn ??
                                      q.selectedOptionText,
                                    ar: q.selectedOptionTextAr,
                                    nl: q.selectedOptionTextNl,
                                    fr: q.selectedOptionTextFr,
                                  },
                                );
                                const correctOptionText = localizeExamText(
                                  language,
                                  {
                                    en:
                                      q.correctOptionTextEn ??
                                      q.correctOptionText,
                                    ar: q.correctOptionTextAr,
                                    nl: q.correctOptionTextNl,
                                    fr: q.correctOptionTextFr,
                                  },
                                );
                                const explanation = localizeExamExplanation(
                                  language,
                                  {
                                    en: q.explanationEn,
                                    ar: q.explanationAr,
                                    nl: q.explanationNl,
                                    fr: q.explanationFr,
                                  },
                                  t(
                                    "practice_exam.review_explanation_unavailable",
                                  ),
                                );
                                const categoryName = localizeExamText(
                                  language,
                                  {
                                    en: q.categoryNameEn ?? q.categoryName,
                                    ar: q.categoryNameAr,
                                    nl: q.categoryNameNl,
                                    fr: q.categoryNameFr,
                                  },
                                );

                                return (
                                <div
                                  key={q.questionId}
                                    className={cn(
                                      "rounded-xl border p-4 space-y-2.5",
                                      q.wasTimeout
                                        ? "border-amber-200 bg-amber-50/40"
                                        : q.isCorrect
                                        ? "border-green-200 bg-green-50/40"
                                        : "border-red-200 bg-red-50/40",
                                  )}
                                >
                                  {/* Header row */}
                                  <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2">
                                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-card border border-border/50 text-xs font-semibold text-foreground">
                                        {qi + 1}
                                      </span>
                                      <span className="text-xs font-medium text-muted-foreground">
                                        {categoryName}
                                      </span>
                                      {q.difficulty ? (
                                        <span className="text-xs font-medium text-muted-foreground">
                                          {t(
                                            `practice_exam.difficulty_${q.difficulty.toLowerCase()}`,
                                          )}
                                        </span>
                                      ) : null}
                                    </div>
                                    {q.wasTimeout ? (
                                      <TimerOff className="h-4 w-4 shrink-0 text-amber-600" />
                                    ) : q.isCorrect ? (
                                      <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                                    ) : (
                                      <XCircle className="h-4 w-4 text-red-500 shrink-0" />
                                    )}
                                  </div>

                                  {q.contentImageUrl ? (
                                    <ExamQuestionImageFrame variant="wide">
                                      <SignImage
                                        src={q.contentImageUrl}
                                        alt={getQuestionText(q)}
                                        className="object-contain"
                                      />
                                    </ExamQuestionImageFrame>
                                  ) : null}

                                  <p className="mx-auto max-w-3xl break-words text-center text-[15px] font-semibold leading-7 text-foreground">
                                    {getQuestionText(q)}
                                  </p>

                                  <div className="grid min-w-0 grid-cols-1 gap-2.5">
                                    <ResultAnswerBlock
                                      label={t("exam.your_answer")}
                                      tone={
                                        q.wasTimeout
                                          ? "neutral"
                                          : q.isCorrect
                                            ? "correct"
                                            : "incorrect"
                                      }
                                    >
                                      {q.wasTimeout
                                        ? t("practice_exam.score_timeout")
                                        : selectedOptionText || "—"}
                                    </ResultAnswerBlock>
                                    {!q.isCorrect && (
                                      <ResultAnswerBlock
                                        label={t("exam.correct_answer")}
                                        tone="correct"
                                      >
                                        {correctOptionText || "—"}
                                      </ResultAnswerBlock>
                                    )}
                                    <ResultAnswerBlock
                                      label={t(
                                        "practice_exam.review_explanation",
                                      )}
                                      tone="neutral"
                                    >
                                      {explanation}
                                    </ResultAnswerBlock>
                                  </div>
                                </div>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-sm text-muted-foreground text-center py-4">
                              {t("exam.results_no_answers")}
                            </p>
                          )}

                          {/* Link to full detail page */}
                          <div className="pt-1">
                            <Link
                              href={`/exam/results/${exam.examId}`}
                              className={cn(
                                "inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-colors",
                                isPassed
                                  ? "border-green-200 text-green-700 hover:bg-green-50"
                                  : "border-red-200 text-red-700 hover:bg-red-50",
                              )}
                            >
                              {t("exam.view_full_results") ??
                                "View full results"}
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!isLoading &&
        !error &&
        (!hasSelectedSignResult || hasSelectedRandomResult) &&
        randomHistory &&
        randomHistory.sessions.length > 0 && (
          <div className="space-y-6">
            {(() => {
              const passedCount = randomHistory.sessions.filter(
                (session) => session.passed,
              ).length;
              const passRate =
                randomHistory.totalSessions > 0
                  ? Math.round(
                      (passedCount / randomHistory.totalSessions) * 100,
                    )
                  : 0;

              return (
                <>
                  {!hasSelectedRandomResult && (
                    <>
                      <div className="border-t border-border/60 pt-6">
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Shuffle className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <h2 className="break-words text-lg font-bold tracking-normal text-foreground">
                              {t("sign_practice.history_title")}
                            </h2>
                          </div>
                        </div>
                      </div>

                      <div className="grid min-w-0 grid-cols-3 overflow-hidden rounded-xl border border-border/70 bg-card divide-x divide-border/60 rtl:divide-x-reverse">
                        <div className="min-w-0 space-y-1 p-4 text-center">
                          <p className="text-xl font-bold text-foreground">
                            {randomHistory.totalSessions}
                          </p>
                          <p className="text-xs font-medium leading-4 text-muted-foreground [overflow-wrap:anywhere]">
                            {t("sign_practice.history_total")}
                          </p>
                        </div>
                        <div className="min-w-0 space-y-1 p-4 text-center">
                          <p className="text-xl font-bold text-green-700">
                            {passedCount}
                          </p>
                          <p className="text-xs font-medium leading-4 text-green-700 [overflow-wrap:anywhere]">
                            {t("dashboard.result_passed")}
                          </p>
                        </div>
                        <div className="min-w-0 space-y-1 p-4 text-center">
                          <p className="text-xl font-bold text-foreground">
                            {passRate}%
                          </p>
                          <p className="text-xs font-medium leading-4 text-muted-foreground [overflow-wrap:anywhere]">
                            {t("progress.pass_rate")}
                          </p>
                        </div>
                      </div>

                    </>
                  )}
                  <div className="space-y-3">
                    {randomHistory.sessions.map((session, index) => {
                      const pct = Math.round(session.scorePercentage ?? 0);
                      const isPassed = session.passed;
                      const isExpanded = expandedRandomId === session.sessionId;
                      const detail = randomDetailsCache[session.sessionId];
                      const isLoadingThis =
                        loadingRandomDetailId === session.sessionId;
                      const isHighlighted =
                        highlightedRandomSessionId === session.sessionId;

                      return (
                        <div
                          key={session.sessionId}
                          data-testid="mixed-sign-exam-result-card"
                          data-exam-result-kind="mixed-sign"
                          className={cn(
                            "overflow-hidden rounded-xl border bg-card transition-colors duration-200",
                            isPassed ? "border-border/70" : "border-border/70",
                            isExpanded ? "border-primary/25" : "",
                            isHighlighted ? "ring-1 ring-primary/20" : "",
                          )}
                        >
                          <div
                            className={cn(
                              "hidden",
                              isPassed
                                ? "bg-green-500"
                                : "bg-red-500",
                            )}
                          />

                          <div
                            className="flex min-w-0 cursor-pointer select-none items-center gap-2 px-4 py-4 text-start transition-colors hover:bg-muted/20 sm:gap-4"
                            onClick={() =>
                              void toggleExpandRandom(session.sessionId)
                            }
                          >
                            <div
                              data-result-part="icon"
                              className={cn(
                                "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                                isPassed
                                  ? "bg-green-100 text-green-600"
                                  : "bg-red-100 text-red-600",
                              )}
                            >
                              {isPassed ? (
                                <Trophy className="h-4 w-4" />
                              ) : (
                                <XCircle className="h-4 w-4" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="flex min-w-0 max-w-full flex-row flex-wrap items-center gap-2">
                                <span
                                  data-result-part="name"
                                  className="line-clamp-2 break-words text-base font-semibold text-foreground sm:line-clamp-1"
                                >
                                  {t("sign_practice.history_session")} #
                                  {hasSelectedRandomResult
                                    ? session.sessionId
                                    : randomHistory.totalSessions - index}
                                </span>
                                <span
                                  data-result-part="status"
                                  className={cn(
                                    "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium",
                                    isPassed
                                      ? "bg-green-100 text-green-700"
                                      : "bg-red-100 text-red-700",
                                  )}
                                >
                                  {isPassed
                                    ? t("exam.passed")
                                    : t("exam.failed")}
                                </span>
                                {isHighlighted && (
                                  <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
                                    {t("sign_practice.history_latest")}
                                  </span>
                                )}
                              </div>

                              <p
                                data-result-part="date"
                                data-calendar="gregory"
                                className="flex min-w-0 max-w-full items-center justify-start gap-1 break-words text-xs text-muted-foreground"
                              >
                                <Clock className="h-4 w-4 shrink-0 opacity-60" />
                                <span className="min-w-0 break-words">
                                  {formatDate(
                                    session.completedAt ?? session.startedAt,
                                  )}
                                </span>
                              </p>

                              <div
                                data-result-part="progress"
                                className="w-full min-w-0 max-w-full space-y-1"
                              >
                                <div className="flex items-center justify-start text-xs">
                                  <span className="text-muted-foreground">
                                    {session.correctAnswers}/
                                    {session.totalQuestions}{" "}
                                    {t("exam.correct_answers")}
                                  </span>
                                </div>
                                <div className="h-1 rounded-full bg-muted overflow-hidden">
                                  <div
                                    className={cn(
                                      "h-full rounded-full transition-[width] duration-500",
                                      isPassed
                                        ? "bg-green-500"
                                        : "bg-red-500",
                                    )}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            </div>

                            <div
                              data-result-part="score"
                              className={cn(
                                "flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl border text-base font-bold leading-none sm:h-12 sm:w-12 sm:text-lg",
                                isPassed
                                  ? "bg-green-50 border-green-200 text-green-700"
                                  : "bg-red-50 border-red-200 text-red-600",
                              )}
                            >
                              <span>{pct}</span>
                              <span className="mt-0.5 text-[11px] font-medium">
                                %
                              </span>
                            </div>

                            {isLoadingThis ? (
                              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
                            ) : isExpanded ? (
                              <ChevronUp
                                data-result-part="chevron"
                                className={cn(
                                  "h-4 w-4 shrink-0",
                                  isPassed ? "text-green-500" : "text-red-400",
                                )}
                              />
                            ) : (
                              <ChevronDown
                                data-result-part="chevron"
                                className={cn(
                                  "h-4 w-4 shrink-0",
                                  isPassed ? "text-green-500" : "text-red-400",
                                )}
                              />
                            )}
                          </div>

                          {isExpanded && (
                            <div
                              className={cn(
                                "border-t p-5",
                                isPassed
                                  ? "border-green-100"
                                  : "border-red-100",
                              )}
                            >
                              {isLoadingThis || !detail ? (
                                <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                  {t("common.loading")}
                                </div>
                              ) : (
                                <div className="space-y-4">
                                  <div className="grid gap-3 sm:grid-cols-3">
                                    <div className="rounded-xl border border-border/50 bg-background/60 px-4 py-3">
                                      <p className="text-xs font-medium text-muted-foreground">
                                        {t("practice_exam.score_correct")}
                                      </p>
                                      <p className="text-lg font-semibold text-green-600">
                                        {detail.correctAnswers}
                                      </p>
                                    </div>
                                    <div className="rounded-xl border border-border/50 bg-background/60 px-4 py-3">
                                      <p className="text-xs font-medium text-muted-foreground">
                                        {t("practice_exam.score_wrong")}
                                      </p>
                                      <p className="text-lg font-semibold text-red-600">
                                        {detail.wrongAnswers}
                                      </p>
                                    </div>
                                    <div className="rounded-xl border border-border/50 bg-background/60 px-4 py-3">
                                      <p className="text-xs font-medium text-muted-foreground">
                                        {t("practice_exam.score_timeout")}
                                      </p>
                                      <p className="text-lg font-semibold text-amber-600">
                                        {detail.unanswered}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="space-y-3">
                                    {detail.questions.map(
                                      (question, questionIndex) => {
                                        const questionText =
                                          language === "ar"
                                            ? question.questionAr
                                            : language === "nl"
                                              ? question.questionNl
                                              : language === "fr"
                                                ? question.questionFr
                                                : question.questionEn;
                                        const correctText =
                                          language === "ar"
                                            ? question.correctChoiceAr
                                            : language === "nl"
                                              ? question.correctChoiceNl
                                              : language === "fr"
                                                ? question.correctChoiceFr
                                                : question.correctChoiceEn;
                                        const selectedText =
                                          language === "ar"
                                            ? question.selectedChoiceAr
                                            : language === "nl"
                                              ? question.selectedChoiceNl
                                              : language === "fr"
                                                ? question.selectedChoiceFr
                                                : question.selectedChoiceEn;
                                        const explanationText =
                                          localizeExamExplanation(
                                            language,
                                            {
                                              en: question.explanationEn,
                                              ar: question.explanationAr,
                                              nl: question.explanationNl,
                                              fr: question.explanationFr,
                                            },
                                            t(
                                              "practice_exam.review_explanation_unavailable",
                                            ),
                                          );

                                        return (
                                          <div
                                            key={question.questionId}
                                            className={cn(
                                              "rounded-xl border p-4 space-y-2.5",
                                              question.isCorrect
                                                ? "border-green-200 bg-green-50/40"
                                                : "border-red-200 bg-red-50/40",
                                            )}
                                          >
                                            <div className="flex items-center justify-between gap-3">
                                              <div className="flex items-center gap-2">
                                                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-card border border-border/50 text-xs font-semibold text-foreground">
                                                  {questionIndex + 1}
                                                </span>
                                                {question.signCode ? (
                                                  <span className="text-xs font-medium text-muted-foreground">
                                                    {question.signCode}
                                                  </span>
                                                ) : null}
                                              </div>
                                              {question.isCorrect ? (
                                                <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                                              ) : (
                                                <XCircle className="h-4 w-4 text-red-500 shrink-0" />
                                              )}
                                            </div>

                                            {question.signImagePath ? (
                                              <ExamQuestionImageFrame variant="review">
                                                <SignImage
                                                  src={question.signImagePath}
                                                  alt={
                                                    question.signCode ??
                                                    questionText
                                                  }
                                                  className="object-contain"
                                                />
                                              </ExamQuestionImageFrame>
                                            ) : null}

                                            <p className="mx-auto max-w-3xl break-words text-center text-[15px] font-semibold leading-7 text-foreground">
                                              {questionText}
                                            </p>

                                            <div className="grid min-w-0 grid-cols-1 gap-2.5">
                                              <ResultAnswerBlock
                                                label={t("exam.your_answer")}
                                                tone={
                                                  question.wasTimeout
                                                    ? "neutral"
                                                    : question.isCorrect
                                                      ? "correct"
                                                      : "incorrect"
                                                }
                                              >
                                                {selectedText || "—"}
                                              </ResultAnswerBlock>

                                              {!question.isCorrect &&
                                              correctText ? (
                                                <ResultAnswerBlock
                                                  label={t(
                                                    "practice_exam.review_correct_answer",
                                                  )}
                                                  tone="correct"
                                                >
                                                  {correctText}
                                                </ResultAnswerBlock>
                                              ) : null}

                                              <ResultAnswerBlock
                                                label={t(
                                                  "practice_exam.review_explanation",
                                                )}
                                                tone="neutral"
                                              >
                                                {explanationText}
                                              </ResultAnswerBlock>
                                            </div>
                                          </div>
                                        );
                                      },
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </div>
        )}

      {!isLoading &&
        !error &&
        !hasSelectedSignResult &&
        signExamHistory &&
        signExamHistory.results.length > 0 && (
          <div className="space-y-6">
            {(() => {
              const passedCount = signExamHistory.results.filter(
                (result) => result.passed,
              ).length;
              const passRate =
                signExamHistory.totalResults > 0
                  ? Math.round(
                      (passedCount / signExamHistory.totalResults) * 100,
                    )
                  : 0;

              return (
                <>
                  {!hasSelectedSignResult && (
                    <>
                  <div className="border-t border-border/60 pt-6">
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Shield className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-semibold text-primary">
                          {t("sign_quiz.history_badge")}
                        </p>
                        <h2 className="break-words text-lg font-bold tracking-normal text-foreground">
                          {t("sign_quiz.history_title")}
                        </h2>
                      </div>
                    </div>
                  </div>

                  <div className="grid min-w-0 grid-cols-3 overflow-hidden rounded-xl border border-border/70 bg-card divide-x divide-border/60 rtl:divide-x-reverse">
                    <div className="min-w-0 space-y-1 p-4 text-center">
                      <p className="text-xl font-bold text-foreground">
                        {signExamHistory.totalResults}
                      </p>
                      <p className="text-xs font-medium leading-4 text-muted-foreground [overflow-wrap:anywhere]">
                        {t("sign_quiz.history_total")}
                      </p>
                    </div>
                    <div className="min-w-0 space-y-1 p-4 text-center">
                      <p className="text-xl font-bold text-green-700">
                        {passedCount}
                      </p>
                      <p className="text-xs font-medium leading-4 text-green-700 [overflow-wrap:anywhere]">
                        {t("dashboard.result_passed")}
                      </p>
                    </div>
                    <div className="min-w-0 space-y-1 p-4 text-center">
                      <p className="text-xl font-bold text-foreground">
                        {passRate}%
                      </p>
                      <p className="text-xs font-medium leading-4 text-muted-foreground [overflow-wrap:anywhere]">
                        {t("progress.pass_rate")}
                      </p>
                    </div>
                  </div>

                    </>
                  )}

                  <div className="space-y-3">
                    {signExamHistory.results.map((result) => {
                      const pct = Math.round(result.scorePercentage ?? 0);
                      const isPassed = result.passed;
                      const isExpanded =
                        expandedSignResultId === result.resultId;
                      const detail = signDetailsCache[result.resultId];
                      const isLoadingThis =
                        loadingSignDetailId === result.resultId;
                      const isHighlighted =
                        highlightedSignResultId === result.resultId;
                      const signName = getStoredSignName(result);

                      return (
                        <div
                          key={result.resultId}
                          data-testid="sign-exam-result-card"
                          data-exam-result-kind="sign-specific"
                          className={cn(
                            "overflow-hidden rounded-xl border bg-card transition-colors duration-200",
                            isPassed ? "border-border/70" : "border-border/70",
                            isExpanded ? "border-primary/25" : "",
                            isHighlighted ? "ring-1 ring-primary/20" : "",
                          )}
                        >
                          <div
                            className={cn(
                              "hidden",
                              isPassed
                                ? "bg-green-500"
                                : "bg-red-500",
                            )}
                          />

                          <div
                            className="flex min-w-0 cursor-pointer select-none items-center gap-2 px-4 py-4 text-start transition-colors hover:bg-muted/20 sm:gap-4"
                            onClick={() =>
                              void toggleExpandSign(result.resultId)
                            }
                          >
                            <div
                              data-result-part="icon"
                              className={cn(
                                "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                                isPassed
                                  ? "bg-green-100 text-green-600"
                                  : "bg-red-100 text-red-600",
                              )}
                            >
                              {isPassed ? (
                                <Trophy className="h-4 w-4" />
                              ) : (
                                <XCircle className="h-4 w-4" />
                              )}
                            </div>

                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="flex min-w-0 max-w-full flex-row flex-wrap items-center gap-2">
                                <span
                                  data-result-part="name"
                                  className="line-clamp-2 min-w-0 max-w-full break-words text-base font-semibold text-foreground sm:truncate"
                                >
                                  {signName}
                                </span>
                                <span
                                  data-result-part="status"
                                  className={cn(
                                    "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium",
                                    isPassed
                                      ? "bg-green-100 text-green-700"
                                      : "bg-red-100 text-red-700",
                                  )}
                                >
                                  {isPassed
                                    ? t("exam.passed")
                                    : t("exam.failed")}
                                </span>
                                {result.routeCode ? (
                                  <span className="inline-flex items-center rounded-md border border-border/60 bg-background px-2 py-1 text-xs font-medium text-muted-foreground">
                                    {result.routeCode}
                                  </span>
                                ) : null}
                                {isHighlighted && (
                                  <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
                                    {t("sign_quiz.history_latest")}
                                  </span>
                                )}
                              </div>

                              <p
                                data-result-part="date"
                                data-calendar="gregory"
                                className="flex min-w-0 max-w-full items-center justify-start gap-1 break-words text-xs text-muted-foreground"
                              >
                                <Clock className="h-4 w-4 shrink-0 opacity-60" />
                                <span className="min-w-0 break-words">
                                  {formatDate(result.completedAt ?? null)}
                                </span>
                              </p>

                              <div
                                data-result-part="progress"
                                className="w-full min-w-0 max-w-full space-y-1"
                              >
                                <div className="flex items-center justify-start text-xs">
                                  <span className="text-muted-foreground">
                                    {result.correctAnswers}/
                                    {result.totalQuestions}{" "}
                                    {t("exam.correct_answers")}
                                  </span>
                                </div>
                                <div className="h-1 rounded-full bg-muted overflow-hidden">
                                  <div
                                    className={cn(
                                      "h-full rounded-full transition-[width] duration-500",
                                      isPassed
                                        ? "bg-green-500"
                                        : "bg-red-500",
                                    )}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            </div>

                            <div
                              data-result-part="score"
                              className={cn(
                                "flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl border text-base font-bold leading-none sm:h-12 sm:w-12 sm:text-lg",
                                isPassed
                                  ? "bg-green-50 border-green-200 text-green-700"
                                  : "bg-red-50 border-red-200 text-red-600",
                              )}
                            >
                              <span>{pct}</span>
                              <span className="mt-0.5 text-[11px] font-medium">
                                %
                              </span>
                            </div>

                            {isLoadingThis ? (
                              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
                            ) : isExpanded ? (
                              <ChevronUp
                                data-result-part="chevron"
                                className={cn(
                                  "h-4 w-4 shrink-0",
                                  isPassed ? "text-green-500" : "text-red-400",
                                )}
                              />
                            ) : (
                              <ChevronDown
                                data-result-part="chevron"
                                className={cn(
                                  "h-4 w-4 shrink-0",
                                  isPassed ? "text-green-500" : "text-red-400",
                                )}
                              />
                            )}
                          </div>

                          {isExpanded && (
                            <div
                              className={cn(
                                "border-t p-5",
                                isPassed
                                  ? "border-green-100"
                                  : "border-red-100",
                              )}
                            >
                              {isLoadingThis || !detail ? (
                                <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                  {t("common.loading")}
                                </div>
                              ) : (
                                <div className="space-y-4">
                                  <div className="grid gap-3 sm:grid-cols-3">
                                    <div className="rounded-xl border border-border/50 bg-background/60 px-4 py-3">
                                      <p className="text-xs font-medium text-muted-foreground">
                                        {t("practice_exam.score_correct")}
                                      </p>
                                      <p className="text-lg font-semibold text-green-600">
                                        {detail.correctAnswers}
                                      </p>
                                    </div>
                                    <div className="rounded-xl border border-border/50 bg-background/60 px-4 py-3">
                                      <p className="text-xs font-medium text-muted-foreground">
                                        {t("practice_exam.score_wrong")}
                                      </p>
                                      <p className="text-lg font-semibold text-red-600">
                                        {detail.wrongAnswers}
                                      </p>
                                    </div>
                                    <div className="rounded-xl border border-border/50 bg-background/60 px-4 py-3">
                                      <p className="text-xs font-medium text-muted-foreground">
                                        {t("practice_exam.score_timeout")}
                                      </p>
                                      <p className="text-lg font-semibold text-amber-600">
                                        {detail.unansweredCount}
                                      </p>
                                    </div>
                                  </div>

                                  {detail.questionResults.length > 0 ? (
                                    <div className="space-y-3">
                                      {detail.questionResults.map(
                                        (question, questionIndex) => {
                                          const selectedText = localizeExamText(language, {
                                            ar: question.selectedTextAr,
                                            nl: question.selectedTextNl,
                                            fr: question.selectedTextFr,
                                            en: question.selectedTextEn,
                                          });
                                          const correctText =
                                            language === "ar"
                                              ? question.correctTextAr
                                              : language === "nl"
                                                ? question.correctTextNl
                                                : language === "fr"
                                                  ? question.correctTextFr
                                                  : question.correctTextEn;
                                          const explanationText =
                                            localizeExamExplanation(
                                              language,
                                              {
                                                en: question.explanationEn,
                                                ar: question.explanationAr,
                                                nl: question.explanationNl,
                                                fr: question.explanationFr,
                                              },
                                              t(
                                                "practice_exam.review_explanation_unavailable",
                                              ),
                                            );

                                          return (
                                            <div
                                              key={question.questionId}
                                              className={cn(
                                                "rounded-xl border p-4 space-y-2.5",
                                                question.isCorrect
                                                  ? "border-green-200 bg-green-50/40"
                                                  : "border-red-200 bg-red-50/40",
                                              )}
                                            >
                                              <div className="flex items-center justify-between gap-3">
                                                <div className="flex items-center gap-2">
                                                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-card border border-border/50 text-xs font-semibold text-foreground">
                                                    {questionIndex + 1}
                                                  </span>
                                                  <span className="text-xs font-medium text-muted-foreground">
                                                    {t(`sign_quiz.${question.difficulty.toLowerCase()}`)}
                                                  </span>
                                                </div>
                                                {question.isCorrect ? (
                                                  <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
                                                ) : (
                                                  <XCircle className="h-4 w-4 text-red-500 shrink-0" />
                                                )}
                                              </div>

                                              {detail.signImagePath ? (
                                                <ExamQuestionImageFrame variant="review">
                                                  <SignImage
                                                    src={detail.signImagePath}
                                                    alt={getStoredSignName(
                                                      detail,
                                                    )}
                                                    className="object-contain"
                                                  />
                                                </ExamQuestionImageFrame>
                                              ) : null}

                                              <p className="mx-auto max-w-3xl break-words text-center text-[15px] font-semibold leading-7 text-foreground">
                                                {getStoredSignQuestionText(
                                                  question,
                                                )}
                                              </p>

                                              <div className="grid min-w-0 grid-cols-1 gap-2.5">
                                                <ResultAnswerBlock
                                                  label={t("exam.your_answer")}
                                                  tone={
                                                    !question.answered
                                                      ? "neutral"
                                                      : question.isCorrect
                                                        ? "correct"
                                                        : "incorrect"
                                                  }
                                                >
                                                  {!question.answered
                                                    ? t("sign_quiz.exam.not_answered")
                                                    : selectedText || (question.isCorrect ? correctText : "") || "\u2014"}
                                                </ResultAnswerBlock>

                                                {!question.isCorrect &&
                                                correctText ? (
                                                  <ResultAnswerBlock
                                                    label={t(
                                                      "practice_exam.review_correct_answer",
                                                    )}
                                                    tone="correct"
                                                  >
                                                    {correctText}
                                                  </ResultAnswerBlock>
                                                ) : null}

                                                <ResultAnswerBlock
                                                  label={t(
                                                    "practice_exam.review_explanation",
                                                  )}
                                                  tone="neutral"
                                                >
                                                  {explanationText}
                                                </ResultAnswerBlock>
                                              </div>
                                            </div>
                                          );
                                        },
                                      )}
                                    </div>
                                  ) : (
                                    <div className="rounded-xl border border-border/50 bg-background/60 px-4 py-3 text-sm text-muted-foreground">
                                      {t("sign_quiz.history_no_review")}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </div>
        )}
    </div>
  );
}

export default function ExamResultsPage() {
  return (
    <Suspense fallback={null}>
      <ExamResultsPageContent />
    </Suspense>
  );
}
