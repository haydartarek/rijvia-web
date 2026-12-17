"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useLocalizedRouter } from "@/hooks/use-localized-router";
import { useScrollToTop } from "@/hooks/use-scroll-to-top";
import { EXAM_ENTRY_PRIMARY_ACTION_CLASS, ExamEntry } from "@/components/exam/exam-entry";
import { ExamLoadError } from "@/components/exam/exam-load-error";
import { ExamTimer } from "@/components/exam/exam-timer";
import { PageLoading } from "@/components/ui/page-loading";
import Link from "@/components/localized-link";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FocusedExamShell } from "@/components/exam/focused-exam-shell";
import { FocusedQuestionCard } from "@/components/exam/focused-question-card";
import { ExamQuestionImageFrame } from "@/components/exam/exam-question-image-frame";
import { ExitConfirmDialog } from "@/components/exam/exit-confirm-dialog";
import { useLanguage } from "@/contexts/language-context";
import { useAuth } from "@/contexts/auth-context";
import { isServiceUnavailable, logApiError } from "@/lib/api";
import { buildLearningLoginHref } from "@/lib/auth-return-url";
import { ServiceUnavailableBanner } from "@/components/ui/service-unavailable-banner";
import { SignImage } from "@/components/traffic-signs/sign-image";
import { resolveTimedAttemptStep } from "@/lib/attempt-lifecycle";
import { getSignCategoryLabel } from "@/lib/sign-category-label";
import {
  startRandomPracticeSession,
  submitRandomPracticeSession,
  abandonRandomPracticeSession,
  type SignQuizQuestion,
} from "@/services/signQuizService";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flag,
  ListChecks,
  Play,
  RefreshCw,
} from "lucide-react";

// --- Types ---

type Phase = "intro" | "loading" | "exam" | "submitting";

const SECONDS_PER_QUESTION = 15;

// --- Main Component ---

export default function RandomPracticePage() {
  const { t, language } = useLanguage();
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const router = useLocalizedRouter();
  const isRTL = language === "ar";

  const [sessionId, setSessionId] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("intro");
  const [questions, setQuestions] = useState<SignQuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(SECONDS_PER_QUESTION);
  const [submitFailed, setSubmitFailed] = useState(false);
  const [serviceUnavailable, setSvcError] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [isLockedUi, setIsLockedUi] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);

  const answersRef = useRef<(number | null)[]>([]);
  const isAdvancingRef = useRef(false);
  const consecutiveUnansweredRef = useRef(0);

  // Loading, the questions and submission replace the intro on the same route.
  // The intro keeps its restored position, except when it returns to explain something.
  useScrollToTop(phase, phase !== "intro" || startError !== null);

  const localize = useCallback(
    (
      en?: string | null,
      ar?: string | null,
      nl?: string | null,
      fr?: string | null,
    ): string => {
      switch (language) {
        case "ar":
          return ar || en || "";
        case "nl":
          return nl || en || "";
        case "fr":
          return fr || en || "";
        default:
          return en || "";
      }
    },
    [language],
  );

  const getDifficultyLabel = (level: string) => {
    switch (level) {
      case "EASY":
        return t("practice_exam.difficulty_easy");
      case "MEDIUM":
        return t("practice_exam.difficulty_medium");
      case "HARD":
        return t("practice_exam.difficulty_hard");
      default:
        return level;
    }
  };

  // --- Lifecycle ---

  const startExam = async () => {
    if (!isAuthenticated) {
      router.push(buildLearningLoginHref("/practice/random", language));
      return;
    }

    setSvcError(false);
    setStartError(null);
    setPhase("loading");
    try {
      const session = await startRandomPracticeSession();
      if (session.questions && session.questions.length > 0) {
        answersRef.current = new Array(session.questions.length).fill(null);
        setSessionId(session.sessionId);
        setQuestions(session.questions);
        setCurrentIndex(0);
        setSelectedOption(null);
        setTimeLeft(SECONDS_PER_QUESTION);
        setIsLockedUi(false);
        isAdvancingRef.current = false;
        consecutiveUnansweredRef.current = 0;
        setPhase("exam");
      } else {
        setPhase("intro");
      }
    } catch (err) {
      logApiError("Failed to load sign practice questions", err);
      if (isServiceUnavailable(err)) setSvcError(true);
      else setStartError(t("sign_practice.cooldown_error"));
      setPhase("intro");
    }
  };

  const abandonSession = useCallback(
    async (target?: string) => {
      if (!sessionId) return;
      setStartError(null);
      try {
        await abandonRandomPracticeSession(sessionId);
        answersRef.current = [];
        consecutiveUnansweredRef.current = 0;
        isAdvancingRef.current = false;
        setSessionId(null);
        setQuestions([]);
        setSelectedOption(null);
        setIsLockedUi(false);
        setPhase("intro");
        if (target) router.push(target);
        // An automatic abandon is otherwise silent: say why nothing was saved.
        else setStartError(t("sign_practice.attempt_discarded"));
      } catch (err) {
        logApiError("Failed to abandon sign practice", err);
        setStartError(t("sign_practice.submit_error"));
        setTimeLeft(SECONDS_PER_QUESTION);
        setIsLockedUi(false);
        isAdvancingRef.current = false;
      }
    },
    [router, sessionId, t],
  );

  const submitAll = useCallback(async () => {
    if (!sessionId) {
      setPhase("intro");
      return;
    }

    setSubmitFailed(false);
    setPhase("submitting");
    const payload = questions.map((q, i) => ({
      questionId: q.id,
      selectedChoiceId: answersRef.current[i] ?? null,
    }));
    try {
      const res = await submitRandomPracticeSession(sessionId, payload);
      router.push(`/exam/results?randomSignExamId=${res.sessionId}`);
    } catch (err) {
      logApiError("Failed to check sign practice answers", err);
      setSubmitFailed(true);
    }
  }, [questions, router, sessionId]);

  const selectOption = useCallback((choiceId: number) => {
    if (isAdvancingRef.current) return;
    setSelectedOption(choiceId);
  }, []);

  const advanceToNext = useCallback(
    (answerToSave: number | null, reason: "manual" | "timeout") => {
      if (isAdvancingRef.current) return;
      isAdvancingRef.current = true;
      setIsLockedUi(true);

      const decision = resolveTimedAttemptStep({
        reason,
        isCurrentAnswered: answerToSave !== null,
        isLastQuestion: currentIndex + 1 >= questions.length,
        consecutiveUnanswered: consecutiveUnansweredRef.current,
      });
      consecutiveUnansweredRef.current = decision.consecutiveUnanswered;
      if (decision.action === "abandon") {
        void abandonSession();
        return;
      }

      answersRef.current[currentIndex] = answerToSave;

      const nextIndex = currentIndex + 1;
      if (decision.action === "submit") {
        void submitAll();
      } else {
        setSelectedOption(null);
        setTimeLeft(SECONDS_PER_QUESTION);
        setIsLockedUi(false);
        isAdvancingRef.current = false;
        setCurrentIndex(nextIndex);
      }
    },
    [abandonSession, currentIndex, questions.length, submitAll],
  );

  useEffect(() => {
    if (phase !== "exam") return;
    if (isAdvancingRef.current) return;

    if (timeLeft <= 0) {
      const autoAdvance = setTimeout(() => {
        advanceToNext(selectedOption, "timeout");
      }, 0);
      return () => clearTimeout(autoAdvance);
    }

    const tick = setTimeout(() => setTimeLeft((prev) => prev - 1), 1000);
    return () => clearTimeout(tick);
  }, [phase, timeLeft, advanceToNext, selectedOption]);

  const backToPracticeContent = isRTL ? (
    <>
      <span>{t("practice_exam.back_practice")}</span>
      <ArrowRight className="h-4 w-4" />
    </>
  ) : (
    <>
      <ArrowLeft className="h-4 w-4" />
      <span>{t("practice_exam.back_practice")}</span>
    </>
  );

  // --- Screens ---

  if (serviceUnavailable) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto max-w-4xl px-4 py-8 md:py-10">
          <ServiceUnavailableBanner
            onRetry={() => {
              setSvcError(false);
              void startExam();
            }}
            className="mx-auto max-w-xl"
          />
        </div>
      </div>
    );
  }

  if (phase === "intro") {
    return (
      <ExamEntry
        dir={isRTL ? "rtl" : "ltr"}
        title={t("sign_practice.intro_title")}
        subtitle={t("sign_practice.intro_subtitle")}
        stats={[
          { label: t("sign_practice.stat_questions"), value: "50" },
          { label: t("sign_practice.stat_time"), value: <bdi dir="ltr">15s</bdi> },
          { label: t("sign_practice.stat_pass"), value: <bdi dir="ltr">41/50</bdi> },
        ]}
        notice={startError ? (
          <Alert variant="destructive" role="alert">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{startError}</AlertDescription>
          </Alert>
        ) : null}
        actions={
          <>
            <Button
              data-testid="sign-exam-start-button"
              size="lg"
              className={EXAM_ENTRY_PRIMARY_ACTION_CLASS}
              disabled={isAuthLoading}
              onClick={() => void startExam()}
            >
              <Play className="h-4 w-4" />
              {t("practice_exam.start_btn")}
            </Button>
            <Button variant="outline" size="lg" className="h-11" asChild>
              <Link href="/practice">{backToPracticeContent}</Link>
            </Button>
          </>
        }
        rulesTitle={t("practice_exam.rules_title")}
        rules={[
          { icon: <ListChecks className="h-4 w-4" />, text: t("practice_exam.rule_choices") },
          { icon: <CheckCircle2 className="h-4 w-4" />, text: t("sign_practice.rule_complete") },
          { icon: <RefreshCw className="h-4 w-4" />, text: t("sign_practice.rule_freshness") },
        ]}
        rulesFooter={
          <div className="border-t border-border/60 pt-3">
            <p className="text-sm font-semibold text-foreground">{t("practice_exam.difficulty_mix")}</p>
            <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
              {[
                [t("practice_exam.difficulty_easy"), "20/50"],
                [t("practice_exam.difficulty_medium"), "20/50"],
                [t("practice_exam.difficulty_hard"), "10/50"],
              ].map(([label, share]) => (
                <div key={label} className="flex gap-2">
                  <dt>{label}</dt>
                  <dd className="font-semibold tabular-nums text-foreground" dir="ltr">{share}</dd>
                </div>
              ))}
            </dl>
          </div>
        }
      />
    );
  }
  if (phase === "submitting" && submitFailed) {
    // The answers are still in memory: resend them instead of restarting the exam.
    return (
      <ExamLoadError
        message={t("exam.submit_failed")}
        onRetry={() => void submitAll()}
        backHref="/practice"
        backLabel={t("practice_exam.back_practice")}
      />
    );
  }

  if (phase === "loading" || phase === "submitting") {
    return (
      <PageLoading
        message={
          phase === "loading"
            ? t("practice_exam.loading")
            : t("practice_exam.submitting")
        }
      />
    );
  }

  if (phase === "exam" && questions.length > 0) {
    const question = questions[currentIndex];
    const progressPct =
      questions.length > 0 ? ((currentIndex + 1) / questions.length) * 100 : 0;
    const timerTone = timeLeft <= 5 ? "urgent" : timeLeft <= 10 ? "warning" : "normal";
    const questionCounter = `${currentIndex + 1} / ${questions.length}`;
    const difficultyLabel = getDifficultyLabel(question.difficulty);

    return (
      <>
        <FocusedExamShell
          dir={isRTL ? "rtl" : "ltr"}
          counter={questionCounter}
          difficultyLabel={difficultyLabel}
          difficultyClassName="bg-primary/10 text-primary"
          timerPill={<ExamTimer seconds={timeLeft} tone={timerTone} />}
          progressPercent={progressPct}
          compactInformationBar
          afterCard={
            <div
              data-testid="exam-actions"
              className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-5 pb-3"
            >
              <Button
                variant="destructive"
                size="lg"
                className="w-full whitespace-normal px-3"
                onClick={() => setShowExitDialog(true)}
              >
                {t("practice_exam.end_exam")}
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="w-full whitespace-normal px-3"
                asChild
              >
                {/* A new tab keeps the answers of the running exam. */}
                <Link href="/contact" target="_blank" rel="noopener noreferrer">
                  <Flag className="h-4 w-4" />
                  {t("practice_exam.report_question")}
                </Link>
              </Button>
            </div>
          }
        >
          <FocusedQuestionCard
            feedback={startError ? <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-semibold text-destructive">{startError}</p> : null}
            compactOptionGap
            compactMobile
            footer={
              <Button
                data-testid="exam-next"
                size="lg"
                onClick={() => advanceToNext(selectedOption, "manual")}
                disabled={isLockedUi || selectedOption === null}
                className="w-full shadow-md"
              >
                {currentIndex + 1 === questions.length ? t("practice_exam.submit_btn") : t("practice_exam.next_btn")}
                {currentIndex + 1 === questions.length ? null : isRTL ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
              </Button>
            }
            headerBadges={
              <span className="inline-flex items-center rounded-md border border-border/60 px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                {getSignCategoryLabel(question.signCode, t)}
              </span>
            }
            difficultyBadge={
              <span
                className="inline-flex min-h-8 items-center rounded-md border border-primary/20 bg-primary/10 px-3 text-xs font-semibold text-primary"
              >
                {difficultyLabel}
              </span>
            }
            media={
          question.signImagePath ? (
                <ExamQuestionImageFrame variant="theory" className="max-lg:max-h-[28svh] max-lg:p-1.5">
                  <SignImage
                    src={question.signImagePath}
                    alt={question.signCode ?? "traffic sign"}
                    className="object-contain"
                  />
                </ExamQuestionImageFrame>
              ) : null
            }
            title={localize(
              question.questionEn,
              question.questionAr,
              question.questionNl,
              question.questionFr,
            )}
            options={question.choices.map((choice) => ({
              key: choice.id,
              text: localize(
                choice.textEn,
                choice.textAr,
                choice.textNl,
                choice.textFr,
              ),
              selected: selectedOption === choice.id,
              disabled: isLockedUi,
              onSelect: () => selectOption(choice.id),
            }))}
          />
        </FocusedExamShell>
        <ExitConfirmDialog
          open={showExitDialog}
          onOpenChange={setShowExitDialog}
          onStay={() => undefined}
          onLeave={() => void abandonSession("/practice")}
          context="practice"
        />
      </>
    );
  }

  return null;
}
