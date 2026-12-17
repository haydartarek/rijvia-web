export type TimedAttemptStepAction = "advance" | "submit" | "abandon";

export function resolveNextTheoryQuestionIndex({
  currentIndex,
  transitionFromIndex,
  totalQuestions,
}: {
  currentIndex: number;
  transitionFromIndex: number;
  totalQuestions: number;
}): number {
  if (
    currentIndex !== transitionFromIndex ||
    currentIndex < 0 ||
    currentIndex >= totalQuestions - 1
  ) {
    return currentIndex;
  }

  return currentIndex + 1;
}

export function resolveTheoryTimedAttemptStep({
  reason,
  isLastQuestion,
  finalizedCount,
  totalQuestions,
  continuousInactivitySeconds,
  questionTimeoutSeconds = 15,
  inactivityLimitSeconds = 60,
}: {
  reason: "answered" | "timeout";
  isLastQuestion: boolean;
  finalizedCount: number;
  totalQuestions: number;
  continuousInactivitySeconds: number;
  questionTimeoutSeconds?: number;
  inactivityLimitSeconds?: number;
}): {
  action: TimedAttemptStepAction;
  continuousInactivitySeconds: number;
} {
  const nextInactivitySeconds =
    reason === "answered"
      ? 0
      : continuousInactivitySeconds + questionTimeoutSeconds;

  if (nextInactivitySeconds >= inactivityLimitSeconds) {
    return {
      action: "abandon",
      continuousInactivitySeconds: nextInactivitySeconds,
    };
  }

  if (!isLastQuestion) {
    return {
      action: "advance",
      continuousInactivitySeconds: nextInactivitySeconds,
    };
  }

  return {
    action: finalizedCount === totalQuestions ? "submit" : "abandon",
    continuousInactivitySeconds: nextInactivitySeconds,
  };
}

// Mixed sign exam: a question that runs out of time counts as wrong, as in the
// theory exam. Three in a row mean nobody is there, and the attempt is dropped.
export function resolveTimedAttemptStep({
  reason,
  isCurrentAnswered,
  isLastQuestion,
  consecutiveUnanswered,
}: {
  reason: "manual" | "timeout";
  isCurrentAnswered: boolean;
  isLastQuestion: boolean;
  consecutiveUnanswered: number;
}): {
  action: TimedAttemptStepAction;
  consecutiveUnanswered: number;
} {
  const nextConsecutiveUnanswered =
    reason === "timeout" && !isCurrentAnswered ? consecutiveUnanswered + 1 : 0;

  if (nextConsecutiveUnanswered >= 3) {
    return {
      action: "abandon",
      consecutiveUnanswered: nextConsecutiveUnanswered,
    };
  }

  return {
    action: isLastQuestion ? "submit" : "advance",
    consecutiveUnanswered: nextConsecutiveUnanswered,
  };
}
