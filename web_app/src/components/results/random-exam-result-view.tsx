"use client";

import { ExamResultView } from "@/components/results/exam-result-view";
import { useLanguage } from "@/contexts/language-context";
import { getSignCategoryLabel } from "@/lib/sign-category-label";
import type { SignRandomPracticeResult } from "@/services/signQuizService";

/** The mixed sign exam, shown with the same result screen as every other exam. */
export function RandomExamResultView({ result }: { result: SignRandomPracticeResult }) {
  const { t } = useLanguage();

  return (
    <ExamResultView
      retryHref="/practice/random"
      showAnalytics={false}
      defaultShowReview
      results={{
        totalQuestions: result.totalQuestions,
        correctAnswers: result.correctAnswers,
        wrongAnswers: result.wrongAnswers,
        unansweredCount: result.unanswered,
        answeredCount: result.answeredCount,
        scorePercentage: result.scorePercentage,
        passed: result.passed,
        passingScore: result.passingScore,
        passingThreshold: result.passingScore,
        timeTakenSeconds: null,
        averageTimePerQuestion: null,
        categoryBreakdown: [],
        incorrectQuestions: [],
        allAnswers: result.questions.map((q) => {
          const category = q.signCode
            ? `${q.signCode} · ${getSignCategoryLabel(q.signCode, t)}`
            : getSignCategoryLabel(q.signCode, t);
          return {
            questionId: q.questionId,
            questionTextEn: q.questionEn,
            questionTextAr: q.questionAr,
            questionTextNl: q.questionNl,
            questionTextFr: q.questionFr,
            selectedOptionText: null,
            selectedOptionTextEn: q.selectedChoiceEn,
            selectedOptionTextAr: q.selectedChoiceAr,
            selectedOptionTextNl: q.selectedChoiceNl,
            selectedOptionTextFr: q.selectedChoiceFr,
            correctOptionText: null,
            correctOptionTextEn: q.correctChoiceEn,
            correctOptionTextAr: q.correctChoiceAr,
            correctOptionTextNl: q.correctChoiceNl,
            correctOptionTextFr: q.correctChoiceFr,
            explanationEn: q.explanationEn,
            explanationAr: q.explanationAr,
            explanationNl: q.explanationNl,
            explanationFr: q.explanationFr,
            categoryName: category,
            categoryCode: q.signCode ?? "",
            contentImageUrl: q.signImagePath ?? undefined,
            difficulty: q.difficulty as "EASY" | "MEDIUM" | "HARD" | null,
            isCorrect: q.isCorrect === true,
            wasTimeout: q.wasTimeout === true,
          };
        }),
      }}
    />
  );
}
