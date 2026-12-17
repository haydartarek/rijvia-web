"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  EXAM_ENTRY_PRIMARY_ACTION_CLASS,
  ExamEntry,
} from "@/components/exam/exam-entry";
import { ServiceUnavailableBanner } from "@/components/ui/service-unavailable-banner";
import { useLanguage } from "@/contexts/language-context";
import { useAuth } from "@/contexts/auth-context";
import { useLocalizedRouter } from "@/hooks/use-localized-router";
import apiClient, { isServiceUnavailable, logApiError } from "@/lib/api";
import { API_ENDPOINTS, EXAM_RULES } from "@/lib/constants";
import { buildLearningLoginHref } from "@/lib/auth-return-url";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  LoaderCircle,
  Play,
  RotateCcw,
  Timer,
  Trophy,
} from "lucide-react";

interface ExamQuestionResponse {
  questionId: number;
  questionOrder: number;
  questionTextEn: string;
  questionTextAr: string;
  questionTextNl: string;
  questionTextFr: string;
  imageUrl?: string | null;
  difficultyLevel: string;
  categoryName?: string | null;
  options: Array<{
    optionId: number;
    optionTextEn: string;
    optionTextAr: string;
    optionTextNl: string;
    optionTextFr: string;
  }>;
}

interface ExamStartResponse {
  examId: number;
  totalQuestions: number;
  timeLimitMinutes: number;
  timeLimitSeconds: number;
  status: "IN_PROGRESS";
  startedAt: string;
  expiresAt: string;
  questions: ExamQuestionResponse[];
  accessMode?: "PREVIEW" | "FULL";
  accessState?:
    | "PREVIEW_ACTIVE"
    | "FREE_LIMIT_REACHED"
    | "FULL_ACTIVE";
  freeQuestionLimit?: number;
  resumeQuestionOrder?: number;
  finalizedQuestionIds?: number[];
}

interface ActiveExamResponse {
  hasActiveExam: boolean;
  activeExam: ExamStartResponse | null;
}

export default function TheoryExamEntry() {
  const router = useLocalizedRouter();
  const { t, language } = useLanguage();
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const isRTL = language === "ar";

  const [activeExam, setActiveExam] = useState<ExamStartResponse | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [isStarting, setIsStarting] = useState(false);
  const [serviceUnavailable, setServiceUnavailable] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const openExam = useCallback(
    (exam: ExamStartResponse) => {
      // The backend /active endpoint is the source of truth.
      // Remove any stale cache left by older frontend versions.
      try {
        localStorage.removeItem("current_exam");
      } catch {
        // Storage availability must never block exam navigation.
      }

      router.push(`/exam/${exam.examId}`);
    },
    [router],
  );

  const loadActiveExam = useCallback(async () => {
    setIsChecking(true);
    setLoadError(false);
    setServiceUnavailable(false);

    try {
      const response = await apiClient.get<ActiveExamResponse>(
        API_ENDPOINTS.EXAMS.ACTIVE,
      );
      setActiveExam(
        response.data.hasActiveExam ? response.data.activeExam : null,
      );
    } catch (error) {
      logApiError("Failed to load active theory exam", error);
      if (isServiceUnavailable(error)) {
        setServiceUnavailable(true);
      } else {
        setLoadError(true);
      }
    } finally {
      setIsChecking(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!isAuthenticated) {
      setActiveExam(null);
      setIsChecking(false);
      return;
    }
    void loadActiveExam();
  }, [isAuthenticated, isAuthLoading, loadActiveExam]);

  const startOrResumeExam = async () => {
    if (!isAuthenticated) {
      router.push(buildLearningLoginHref("/exam", language));
      return;
    }

    if (
      activeExam &&
      activeExam.accessState !== "FREE_LIMIT_REACHED"
    ) {
      openExam(activeExam);
      return;
    }

    setIsStarting(true);
    setLoadError(false);
    setServiceUnavailable(false);

    try {
      const response = await apiClient.post<ExamStartResponse>(
        API_ENDPOINTS.EXAMS.START,
      );
      openExam(response.data);
    } catch (error) {
      logApiError("Failed to start persistent theory exam", error);
      if (isServiceUnavailable(error)) {
        setServiceUnavailable(true);
      } else {
        setLoadError(true);
      }
    } finally {
      setIsStarting(false);
    }
  };

  if (serviceUnavailable) {
    return (
      <div className="flex min-h-[calc(100vh-74px)] items-center justify-center px-4">
        <ServiceUnavailableBanner
          onRetry={() => void loadActiveExam()}
          className="max-w-md"
        />
      </div>
    );
  }

  const busy = isAuthLoading || isChecking || isStarting;

  return (
    <ExamEntry
      dir={isRTL ? "rtl" : "ltr"}
      title={t("practice_exam.intro_title")}
      subtitle={t("practice_exam.intro_subtitle")}
      stats={[
        { label: t("exam.total_questions"), value: EXAM_RULES.TOTAL_QUESTIONS },
        {
          label: t("exam.duration"),
          value: (
            <>
              <bdi dir="ltr" aria-hidden="true">
                {EXAM_RULES.DURATION_WHOLE_MINUTES}:
                {String(EXAM_RULES.DURATION_REMAINING_SECONDS).padStart(2, "0")}
              </bdi>
              <span className="sr-only">
                {t("exam.duration_value", {
                  minutes: EXAM_RULES.DURATION_WHOLE_MINUTES,
                  seconds: EXAM_RULES.DURATION_REMAINING_SECONDS,
                })}
              </span>
            </>
          ),
        },
        {
          label: t("exam.pass_score"),
          value: <bdi dir="ltr">{`${EXAM_RULES.PASSING_SCORE}/${EXAM_RULES.TOTAL_QUESTIONS}`}</bdi>,
        },
      ]}
      notice={loadError ? (
        <Alert variant="destructive" role="alert">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{t("exam.load_failed")}</AlertDescription>
        </Alert>
      ) : null}
      actions={
        <Button
          data-testid="exam-start-button"
          size="lg"
          className={EXAM_ENTRY_PRIMARY_ACTION_CLASS}
          disabled={busy}
          onClick={() => void startOrResumeExam()}
        >
          {busy ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : activeExam ? (
            <RotateCcw className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4" />
          )}

          <span data-testid="exam-start-button-label">
            {busy
              ? t("exam.starting")
              : activeExam
                ? t("exam.back_to_exam_start")
                : t("practice_exam.start_btn")}
          </span>
        </Button>
      }
      rulesTitle={t("exam.rules.title")}
      rules={[
        { icon: <CheckCircle2 className="h-4 w-4" />, text: t("exam.rules.content.totalQuestions") },
        { icon: <Timer className="h-4 w-4" />, text: t("exam.rules.content.timeLimit") },
        { icon: <Trophy className="h-4 w-4" />, text: t("exam.rules.content.passScore") },
        { icon: <ClipboardList className="h-4 w-4" />, text: t("exam.rules.content.submission") },
      ]}
    />
  );
}
