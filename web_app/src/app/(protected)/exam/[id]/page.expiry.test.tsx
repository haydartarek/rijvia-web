import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";

import { toast } from "sonner";

import apiClient, { logApiError } from "@/lib/api";
import { useExamQuestionPresentation } from "@/hooks/use-exam-question-presentation";
import ExamQuestionsPage from "./page";

const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockBack = jest.fn();

const mockRouter = {
  replace: mockReplace,
  push: mockPush,
  back: mockBack,
};

const mockTranslate = (key: string) => key;

jest.mock("next/navigation", () => ({
  useParams: () => ({ id: "42" }),
}));

jest.mock("@/hooks/use-localized-router", () => ({
  useLocalizedRouter: () => mockRouter,
}));

jest.mock("@/contexts/language-context", () => ({
  useLanguage: () => ({
    language: "en",
    isRTL: false,
    t: mockTranslate,
  }),
}));

jest.mock("@/lib/api", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
  },
  isServiceUnavailable: () => false,
  logApiError: jest.fn(),
}));

jest.mock(
  "@/hooks/use-exam-question-presentation",
  () => ({
    useExamQuestionPresentation: jest.fn(),
  }),
);

jest.mock("@/components/localized-link", () => ({
  __esModule: true,
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

jest.mock(
  "@/components/exam/exit-confirm-dialog",
  () => ({
    ExitConfirmDialog: () => null,
  }),
);

jest.mock(
  "@/components/exam/free-exam-paywall",
  () => ({
    FreeExamPaywall: ({
      open,
      examId,
    }: {
      open: boolean;
      examId: number;
    }) =>
      open ? (
        <div
          role="dialog"
          data-testid="free-exam-paywall"
        >
          PAYWALL EXAM {examId}
        </div>
      ) : null,
  }),
);

jest.mock(
  "@/components/exam/focused-exam-shell",
  () => ({
    FocusedExamShell: ({
      children,
      afterCard,
      counter,
      timerPill,
    }: {
      children: ReactNode;
      afterCard?: ReactNode;
      counter?: ReactNode;
      timerPill?: ReactNode;
    }) => (
      <main>
        <div data-testid="exam-counter">
          {counter}
        </div>
        <div data-testid="exam-timer">
          {timerPill}
        </div>
        {children}
        {afterCard}
      </main>
    ),
  }),
);

jest.mock(
  "@/components/exam/focused-question-card",
  () => ({
    FocusedQuestionCard: ({
      title,
      difficultyBadge,
      options,
      feedback,
      footer,
    }: {
      title?: ReactNode;
      difficultyBadge?: ReactNode;
      feedback?: ReactNode;
      footer?: ReactNode;
      options: Array<{
        key: number | string;
        text: ReactNode;
        disabled?: boolean;
        onSelect: () => void;
      }>;
    }) => (
      <section>
        <h1>{title}</h1>
        <div data-testid="exam-difficulty">{difficultyBadge}</div>

        <div>
          {options.map((option) => (
            <button
              key={option.key}
              type="button"
              disabled={option.disabled}
              onClick={option.onSelect}
            >
              {option.text}
            </button>
          ))}
        </div>

        {feedback}
        {footer}
      </section>
    ),
  }),
);

jest.mock("next/image", () => ({
  __esModule: true,
  default: () => null,
  getImageProps: () => ({
    props: {},
  }),
}));

jest.mock("@/lib/image-utils", () => ({
  convertToPublicImageUrl: () => null,
}));

jest.mock("sonner", () => ({
  toast: {
    error: jest.fn(),
    info: jest.fn(),
    success: jest.fn(),
  },
}));


const get = apiClient.get as jest.Mock;
const post = apiClient.post as jest.Mock;
const presentation = useExamQuestionPresentation as jest.Mock;
const toastError = toast.error as jest.Mock;

const ANSWER_URL = "/exams/simulations/42/questions/1/answer";
const TIMEOUT_URL = "/exams/simulations/42/questions/1/timeout";

function httpError(status: number, data?: unknown) {
  return Object.assign(new Error(`Request failed with status code ${status}`), {
    response: { status, data },
  });
}

const expiredError = () =>
  httpError(409, {
    error: "ExamExpiredException",
    message: "Exam time limit exceeded",
    examId: 42,
  });

function singleQuestionExam(accessMode: "FULL" | "PREVIEW" = "FULL") {
  return {
    data: {
      hasActiveExam: true,
      activeExam: {
        examId: 42,
        totalQuestions: 50,
        startedAt: "2026-09-20T12:00:00Z",
        expiresAt: "2026-09-20T12:12:30Z",
        questions: [
          {
            questionId: 1,
            questionOrder: 1,
            questionTextEn: "Question 1",
            questionTextAr: "Question 1",
            questionTextNl: "Question 1",
            questionTextFr: "Question 1",
            difficultyLevel: "EASY",
            options: [
              {
                optionId: 11,
                optionTextEn: "Q1 A",
                optionTextAr: "Q1 A",
                optionTextNl: "Q1 A",
                optionTextFr: "Q1 A",
              },
              {
                optionId: 12,
                optionTextEn: "Q1 B",
                optionTextAr: "Q1 B",
                optionTextNl: "Q1 B",
                optionTextFr: "Q1 B",
              },
            ],
          },
        ],
        accessMode,
        accessState: accessMode === "FULL" ? "FULL_ACTIVE" : "PREVIEW_ACTIVE",
        freeQuestionLimit: 10,
        resumeQuestionOrder: 1,
        finalizedQuestionIds: [],
      },
    },
  };
}

async function openExam() {
  render(<ExamQuestionsPage />);
  expect(await screen.findByText("Question 1")).toBeVisible();
}

describe("theory exam expiry handling", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    get.mockReset();
    post.mockReset();
    post.mockResolvedValue({ data: {} });
    get.mockResolvedValue(singleQuestionExam());
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("an answer rejected as expired ends the attempt and accepts nothing more", async () => {
    localStorage.setItem("current_exam", "42");
    post.mockImplementation(async (url: string) => {
      if (url === ANSWER_URL) throw expiredError();
      return { data: {} };
    });
    await openExam();

    fireEvent.click(screen.getByRole("button", { name: "Q1 A" }));

    expect(await screen.findByRole("heading", { level: 1, name: "exam.expired_title" })).toBeVisible();
    expect(screen.getAllByText("exam.expired_description").length).toBeGreaterThan(0);
    expect(screen.queryByText("Question 1")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Q1 A" })).not.toBeInTheDocument();
    expect(toastError).not.toHaveBeenCalled();
    expect(localStorage.getItem("current_exam")).toBeNull();

    // An expired attempt is never completed, so the learner is not sent to result analytics.
    expect(mockPush).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
    expect(post).not.toHaveBeenCalledWith("/exams/simulations/42/submit");
    expect(screen.getByRole("link", { name: "exam.session_ended_action" })).toHaveAttribute(
      "href",
      "/exam",
    );

    // The countdown stays stopped: no timeout call is made for the expired attempt.
    const realNow = Date.now.bind(Date);
    jest.spyOn(Date, "now").mockImplementation(() => realNow() + 20_000);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 700));
    });
    expect(post).not.toHaveBeenCalledWith(TIMEOUT_URL);
  });

  test("a timeout rejected as expired also ends the attempt", async () => {
    post.mockImplementation(async (url: string) => {
      if (url === TIMEOUT_URL) throw expiredError();
      return { data: {} };
    });
    await openExam();

    const realNow = Date.now.bind(Date);
    jest.spyOn(Date, "now").mockImplementation(() => realNow() + 20_000);

    expect(await screen.findByRole("heading", { level: 1, name: "exam.expired_title" })).toBeVisible();
    expect(post).toHaveBeenCalledWith(TIMEOUT_URL);
    expect(toastError).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  test("a rejected presentation report shows the expiry before another answer is possible", async () => {
    await openExam();
    const calls = presentation.mock.calls;
    const onRejected = calls[calls.length - 1][3] as (error: unknown) => void;

    act(() => onRejected(expiredError()));

    expect(await screen.findByRole("heading", { level: 1, name: "exam.expired_title" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Q1 A" })).not.toBeInTheDocument();
  });

  test("a presentation failure that is not an expiry keeps the exam running", async () => {
    await openExam();
    const calls = presentation.mock.calls;
    const onRejected = calls[calls.length - 1][3] as (error: unknown) => void;

    act(() => onRejected(httpError(500)));

    expect(screen.getByText("Question 1")).toBeVisible();
    expect(screen.queryAllByText("exam.expired_title")).toHaveLength(0);
  });

  test("an answer sent after the attempt closed shows a clear message, rolls back and logs no console error", async () => {
    post.mockImplementation(async (url: string) => {
      if (url === ANSWER_URL) {
        throw httpError(409, { error: "ExamNotActiveException", message: "not active" });
      }
      return { data: {} };
    });
    await openExam();

    fireEvent.click(screen.getByRole("button", { name: "Q1 A" }));

    await waitFor(() => expect(toastError).toHaveBeenCalledWith("exam.answer_closed"));
    expect(toastError).not.toHaveBeenCalledWith("exam.answer_save_failed");
    expect(logApiError).not.toHaveBeenCalled();
    expect(screen.queryAllByText("exam.expired_title")).toHaveLength(0);
    expect(screen.getByText("Question 1")).toBeVisible();
    expect(screen.getByRole("button", { name: "Q1 A" })).toBeEnabled();
  });

  test("another 409 conflict keeps the generic save error and rolls the answer back", async () => {
    post.mockImplementation(async (url: string) => {
      if (url === ANSWER_URL) {
        throw httpError(409, { error: "SomethingElseException", message: "conflict" });
      }
      return { data: {} };
    });
    await openExam();

    fireEvent.click(screen.getByRole("button", { name: "Q1 A" }));

    await waitFor(() => expect(toastError).toHaveBeenCalledWith("exam.answer_save_failed"));
    expect(screen.queryAllByText("exam.expired_title")).toHaveLength(0);
    expect(screen.getByText("Question 1")).toBeVisible();
    expect(screen.getByRole("button", { name: "Q1 A" })).toBeEnabled();
  });

  test("a 409 without the expiry error code is not treated as expiry", async () => {
    post.mockImplementation(async (url: string) => {
      if (url === ANSWER_URL) throw httpError(409);
      return { data: {} };
    });
    await openExam();

    fireEvent.click(screen.getByRole("button", { name: "Q1 A" }));

    await waitFor(() => expect(toastError).toHaveBeenCalledWith("exam.answer_save_failed"));
    expect(screen.queryAllByText("exam.expired_title")).toHaveLength(0);
  });

  test("a network failure is not an expiry and the learner can retry the answer", async () => {
    let attempts = 0;
    post.mockImplementation(async (url: string) => {
      if (url === ANSWER_URL) {
        attempts += 1;
        if (attempts === 1) {
          throw Object.assign(new Error("Network Error"), { code: "ERR_NETWORK" });
        }
      }
      return { data: {} };
    });
    await openExam();

    fireEvent.click(screen.getByRole("button", { name: "Q1 A" }));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith("exam.answer_save_failed"));
    expect(screen.queryAllByText("exam.expired_title")).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "Q1 A" }));
    await waitFor(() => expect(attempts).toBe(2));
    expect(screen.queryAllByText("exam.expired_title")).toHaveLength(0);
    expect(screen.getByText("Question 1")).toBeVisible();
  });

  test("a persisted EXPIRED attempt is not loaded again and never shows results", async () => {
    // The backend reports no active exam once the attempt is EXPIRED.
    get.mockResolvedValue({ data: { hasActiveExam: false } });

    render(<ExamQuestionsPage />);

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/exam"));
    expect(screen.queryByText("Question 1")).not.toBeInTheDocument();
    expect(mockPush).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalledWith(expect.stringContaining("results"));
  });

  test("the paywall response keeps its own behaviour and is not shown as expiry", async () => {
    get.mockResolvedValue(singleQuestionExam("PREVIEW"));
    post.mockImplementation(async (url: string) => {
      if (url === ANSWER_URL) {
        throw httpError(403, {
          error: "FreeExamLimitReachedException",
          code: "FREE_LIMIT_REACHED",
        });
      }
      return { data: {} };
    });
    await openExam();

    fireEvent.click(screen.getByRole("button", { name: "Q1 A" }));

    expect(await screen.findByTestId("free-exam-paywall")).toBeVisible();
    expect(screen.queryAllByText("exam.expired_title")).toHaveLength(0);
    expect(toastError).not.toHaveBeenCalled();
  });
});
