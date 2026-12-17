"use client";

import { useEffect, useState } from "react";
import { ExamResultView } from "@/components/results/exam-result-view";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/language-context";
import { useScrollToTop } from "@/hooks/use-scroll-to-top";
import { getPracticeResults, type SignPracticeResult } from "@/services/signQuizService";
import { resolveTrafficSignImage } from "@/lib/sign-image-resolver";
import type { TrafficSign } from "@/lib/types";
import { logApiError } from "@/lib/api";

export function SignPracticeResultView({ sessionId, sign, onRetry }: {
  sessionId: number;
  sign: TrafficSign;
  onRetry: () => void;
}) {
  const { t } = useLanguage();
  useScrollToTop();
  const [result, setResult] = useState<SignPracticeResult | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getPracticeResults(sessionId).then((data) => {
      if (cancelled) return;
      if (data.sessionId !== sessionId || data.status !== "COMPLETED") {
        setError(true);
        return;
      }
      setResult(data);
    }).catch((err) => {
      if (cancelled) return;
      logApiError("Failed to load completed practice results", err);
      setError(true);
    });
    return () => { cancelled = true; };
  }, [sessionId, attempt]);

  if (error || !result) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-8 text-center" role="status">
        <p>{t(error ? "sign_quiz.error_load" : "exam.results_loading")}</p>
        {error && <Button onClick={() => { setError(false); setAttempt((n) => n + 1); }}>{t("practice.retry")}</Button>}
      </div>
    );
  }

  const passingScore = Math.ceil(result.totalQuestions * 0.8);
  const answeredCount = result.questionResults.length;

  return (
    <ExamResultView
      practiceMode
      onRetry={onRetry}
      showAnalytics={false}
      results={{
        totalQuestions: result.totalQuestions,
        correctAnswers: result.correctAnswers,
        wrongAnswers: result.wrongAnswers,
        scorePercentage: result.scorePercentage,
        passed: result.passed,
        passingScore,
        passingThreshold: passingScore,
        answeredCount,
        unansweredCount: Math.max(0, result.totalQuestions - answeredCount),
        timeTakenSeconds: null,
        averageTimePerQuestion: null,
        categoryBreakdown: [],
        incorrectQuestions: [],
        allAnswers: result.questionResults.map((q) => ({
          questionId: q.questionId,
          questionTextEn: q.questionEn,
          questionTextAr: q.questionAr,
          questionTextNl: q.questionNl,
          questionTextFr: q.questionFr,
          selectedOptionText: null,
          selectedOptionTextEn: q.selectedTextEn ?? (q.isCorrect ? q.correctTextEn : null),
          selectedOptionTextAr: q.selectedTextAr ?? (q.isCorrect ? q.correctTextAr : null),
          selectedOptionTextNl: q.selectedTextNl ?? (q.isCorrect ? q.correctTextNl : null),
          selectedOptionTextFr: q.selectedTextFr ?? (q.isCorrect ? q.correctTextFr : null),
          correctOptionText: null,
          correctOptionTextEn: q.correctTextEn,
          correctOptionTextAr: q.correctTextAr,
          correctOptionTextNl: q.correctTextNl,
          correctOptionTextFr: q.correctTextFr,
          explanationEn: q.explanationEn,
          explanationAr: q.explanationAr,
          explanationNl: q.explanationNl,
          explanationFr: q.explanationFr,
          categoryName: result.signCode,
          categoryNameEn: result.nameEn || sign.nameEn,
          categoryNameAr: result.nameAr || sign.nameAr,
          categoryNameNl: result.nameNl || sign.nameNl,
          categoryNameFr: result.nameFr || sign.nameFr,
          categoryCode: result.signCode,
          contentImageUrl: resolveTrafficSignImage(sign),
          difficulty: q.difficulty,
          isCorrect: q.isCorrect,
          wasTimeout: false,
        })),
      }}
    />
  );
}
