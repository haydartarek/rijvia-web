import { resolveTimedAttemptStep } from "./attempt-lifecycle";

describe("mixed sign exam question steps", () => {
  const step = (over: Partial<Parameters<typeof resolveTimedAttemptStep>[0]>) =>
    resolveTimedAttemptStep({
      reason: "timeout",
      isCurrentAnswered: false,
      isLastQuestion: false,
      consecutiveUnanswered: 0,
      ...over,
    });

  it("moves on after one question runs out of time", () => {
    expect(step({})).toEqual({ action: "advance", consecutiveUnanswered: 1 });
  });

  it("submits at the last question even when a question was missed", () => {
    expect(step({ isLastQuestion: true }).action).toBe("submit");
    expect(step({ isLastQuestion: true, reason: "manual", isCurrentAnswered: true }).action).toBe("submit");
  });

  it("drops the attempt after three questions in a row run out", () => {
    expect(step({ consecutiveUnanswered: 2 }).action).toBe("abandon");
    expect(step({ consecutiveUnanswered: 2, isLastQuestion: true }).action).toBe("abandon");
  });
});
