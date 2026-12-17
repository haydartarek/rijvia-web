import {
  canSubmitTheoryExam,
  isExamExpiredError,
  isExamNotActiveError,
  isPreviewBoundary,
  resolveVisibleResumeIndex,
  resolvePreviewOptionState,
} from "./theory-exam-access";

describe("theory exam preview client contract", () => {
  test("question eleven resume clamps safely while only ten preview questions are visible", () => {
    expect(resolveVisibleResumeIndex(11, 10)).toBe(9);
  });

  test("normal preview resume resolves to the server question order", () => {
    expect(resolveVisibleResumeIndex(6, 10)).toBe(5);
  });

  test("question ten is the preview boundary", () => {
    expect(
      isPreviewBoundary({
        accessMode: "PREVIEW",
        freeQuestionLimit: 10,
        questionOrder: 10,
      }),
    ).toBe(true);
  });

  test("ten finalized preview questions can never submit a fifty question exam", () => {
    expect(
      canSubmitTheoryExam({
        finalizedCount: 10,
        totalQuestions: 50,
        accessState: "FREE_LIMIT_REACHED",
      }),
    ).toBe(false);
  });

  test("a full fifty-question attempt can submit after all fifty are finalized", () => {
    expect(
      canSubmitTheoryExam({
        finalizedCount: 50,
        totalQuestions: 50,
        accessState: "FULL_ACTIVE",
      }),
    ).toBe(true);
  });

  test("preview feedback marks the correct option green", () => {
    expect(
      resolvePreviewOptionState({
        optionId: 22,
        selectedOptionId: 11,
        correctOptionId: 22,
        hasFeedback: true,
      }),
    ).toBe("correct");
  });

  test("preview feedback marks a wrong selected option incorrect", () => {
    expect(
      resolvePreviewOptionState({
        optionId: 11,
        selectedOptionId: 11,
        correctOptionId: 22,
        hasFeedback: true,
      }),
    ).toBe("incorrect");
  });

  test("preview feedback makes unrelated options neutral", () => {
    expect(
      resolvePreviewOptionState({
        optionId: 33,
        selectedOptionId: 11,
        correctOptionId: 22,
        hasFeedback: true,
      }),
    ).toBe("neutral");
  });

  test("full/blind mode keeps the normal selected state without feedback", () => {
    expect(
      resolvePreviewOptionState({
        optionId: 11,
        selectedOptionId: 11,
        correctOptionId: undefined,
        hasFeedback: false,
      }),
    ).toBe("selected");
  });
});

describe("isExamExpiredError", () => {
  const conflict = (data?: unknown) => ({ response: { status: 409, data } });

  test("recognises only the canonical ExamExpiredException conflict", () => {
    expect(isExamExpiredError(conflict({ error: "ExamExpiredException", examId: 42 }))).toBe(true);
  });

  test("does not treat other conflicts as expiry", () => {
    expect(isExamExpiredError(conflict({ error: "ExamNotActiveException" }))).toBe(false);
    expect(isExamExpiredError(conflict({ message: "exam expired" }))).toBe(false);
    expect(isExamExpiredError(conflict())).toBe(false);
    expect(isExamExpiredError(conflict("ExamExpiredException"))).toBe(false);
  });

  test("does not treat other statuses, paywall or network failures as expiry", () => {
    const body = { error: "ExamExpiredException" };
    expect(isExamExpiredError({ response: { status: 403, data: { code: "FREE_LIMIT_REACHED" } } })).toBe(false);
    expect(isExamExpiredError({ response: { status: 400, data: body } })).toBe(false);
    expect(isExamExpiredError({ response: { status: 401, data: body } })).toBe(false);
    expect(isExamExpiredError(new Error("Network Error"))).toBe(false);
    expect(isExamExpiredError(null)).toBe(false);
    expect(isExamExpiredError(undefined)).toBe(false);
  });
});

describe("isExamNotActiveError", () => {
  test("recognises only the canonical ExamNotActiveException conflict", () => {
    expect(isExamNotActiveError({ response: { status: 409, data: { error: "ExamNotActiveException" } } })).toBe(true);
    expect(isExamNotActiveError({ response: { status: 409, data: { error: "ExamExpiredException" } } })).toBe(false);
    expect(isExamNotActiveError({ response: { status: 400, data: { error: "ExamNotActiveException" } } })).toBe(false);
    expect(isExamNotActiveError({ response: { status: 409 } })).toBe(false);
    expect(isExamNotActiveError(new Error("Network Error"))).toBe(false);
    expect(isExamNotActiveError(null)).toBe(false);
  });
});
