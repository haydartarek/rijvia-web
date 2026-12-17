import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ExamResultsPageContent } from "@/app/(protected)/exam/results/page";
import apiClient from "@/lib/api";
import {
  getRandomPracticeHistory,
  getRandomPracticeResult,
  getSignExamHistory,
} from "@/services/signQuizService";

let mockRandomSignExamId: string | null = "10";
const mockT = (key: string) => key;
const mockUser = { id: 1 };

jest.mock("next/navigation", () => ({
  useSearchParams: () => ({
    get: (key: string) =>
      key === "randomSignExamId" ? mockRandomSignExamId : null,
  }),
}));

jest.mock("@/contexts/language-context", () => ({
  useLanguage: () => ({
    language: "ar",
    t: mockT,
  }),
}));

jest.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: mockUser }),
}));

jest.mock("@/components/localized-link", () => {
  return function MockLink({
    href,
    children,
  }: {
    href: string;
    children: React.ReactNode;
  }) {
    return <a href={href}>{children}</a>;
  };
});

jest.mock("@/lib/api", () => ({
  __esModule: true,
  default: { get: jest.fn() },
  isServiceUnavailable: () => false,
  logApiError: jest.fn(),
}));

jest.mock("@/services/signQuizService", () => ({
  getRandomPracticeHistory: jest.fn(),
  getRandomPracticeResult: jest.fn(),
  getSignExamHistory: jest.fn(),
  getSignExamResultById: jest.fn(),
}));

const mockedApiGet = apiClient.get as jest.Mock;
const mockedRandomHistory = getRandomPracticeHistory as jest.Mock;
const mockedRandomResult = getRandomPracticeResult as jest.Mock;
const mockedSignHistory = getSignExamHistory as jest.Mock;

describe("random sign exam review", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRandomSignExamId = "10";
    mockedApiGet.mockResolvedValue({ data: { totalExams: 0, exams: [] } });
    mockedRandomHistory.mockResolvedValue({
      totalSessions: 1,
      sessions: [
        {
          sessionId: 10,
          status: "COMPLETED",
          totalQuestions: 1,
          answeredCount: 1,
          correctAnswers: 0,
          wrongAnswers: 1,
          unanswered: 0,
          scorePercentage: 0,
          passed: false,
          passingScore: 1,
          startedAt: "2026-08-04T10:00:00",
          completedAt: "2026-08-04T10:01:00",
        },
      ],
    });
    mockedSignHistory.mockResolvedValue({ totalResults: 0, results: [] });
    mockedRandomResult.mockResolvedValue({
      sessionId: 10,
      status: "COMPLETED",
      startedAt: "2026-08-04T10:00:00",
      completedAt: "2026-08-04T10:01:00",
      totalQuestions: 1,
      answeredCount: 1,
      correctAnswers: 0,
      wrongAnswers: 1,
      unanswered: 0,
      scorePercentage: 0,
      passed: false,
      passingScore: 1,
      questions: [
        {
          questionId: 101,
          questionNl: "Vraag",
          questionEn: "Question",
          questionFr: "Question",
          questionAr: "السؤال",
          selectedChoiceId: 2,
          selectedChoiceNl: "Gekozen fout antwoord",
          selectedChoiceEn: "Selected wrong answer",
          selectedChoiceFr: "Réponse incorrecte choisie",
          selectedChoiceAr: "الإجابة الخاطئة المختارة",
          correctChoiceId: 1,
          correctChoiceNl: "Juist antwoord",
          correctChoiceEn: "Correct answer",
          correctChoiceFr: "Bonne réponse",
          correctChoiceAr: "الإجابة الصحيحة",
          isCorrect: false,
          wasTimeout: false,
          explanationNl: "Uitleg",
          explanationEn: "Explanation",
          explanationFr: "Explication",
          explanationAr: "التفسير",
          signCode: "A1",
          signImagePath: null,
          difficulty: "EASY",
        },
      ],
    });
  });

  it("shows the persisted selected answer separately from the correct answer", async () => {
    render(<ExamResultsPageContent />);

    await waitFor(() => {
      expect(screen.getByText("الإجابة الخاطئة المختارة")).toBeVisible();
      expect(screen.getByText("الإجابة الصحيحة")).toBeVisible();
    });
    expect(mockedRandomResult).toHaveBeenCalledWith(10);
    expect(mockedRandomHistory).not.toHaveBeenCalled();
    expect(mockedApiGet).not.toHaveBeenCalled();
    expect(mockedSignHistory).not.toHaveBeenCalled();
    expect(screen.getAllByTestId("mixed-sign-exam-result-card")).toHaveLength(1);
    expect(screen.queryByText("user_sidebar.exam_history_title")).not.toBeInTheDocument();
    expect(screen.queryByText("sign_practice.history_total")).not.toBeInTheDocument();
    expect(screen.queryByText("progress.pass_rate")).not.toBeInTheDocument();
  });

  it("localizes theory answers and renders the saved explanation", async () => {
    mockRandomSignExamId = null;
    mockedRandomHistory.mockResolvedValue({ totalSessions: 0, sessions: [] });
    mockedApiGet.mockImplementation((url: string) => {
      if (url === "/exams/simulations/history") {
        return Promise.resolve({
          data: {
            totalExams: 1,
            exams: [
              {
                examId: 22,
                startedAt: "2026-08-04T10:00:00Z",
                completedAt: "2026-08-04T10:10:00Z",
                status: "COMPLETED",
                scorePercentage: 0,
                totalQuestions: 1,
                correctAnswers: 0,
                passed: false,
              },
            ],
          },
        });
      }

      return Promise.resolve({
        data: {
          categoryBreakdown: [],
          allAnswers: [
            {
              questionId: 5,
              questionTextEn: "English question",
              questionTextAr: "السؤال العربي",
              questionTextNl: "Nederlandse vraag",
              questionTextFr: "Question française",
              selectedOptionText: "English selected",
              selectedOptionTextEn: "English selected",
              selectedOptionTextAr: "الإجابة العربية المختارة",
              selectedOptionTextNl: "Gekozen antwoord",
              selectedOptionTextFr: "Réponse choisie",
              correctOptionText: "English correct",
              correctOptionTextEn: "English correct",
              correctOptionTextAr: "الإجابة العربية الصحيحة",
              correctOptionTextNl: "Juist antwoord",
              correctOptionTextFr: "Bonne réponse",
              explanationEn: "English explanation",
              explanationAr: "الشرح العربي المحفوظ",
              explanationNl: "Nederlandse uitleg",
              explanationFr: "Explication française",
              categoryName: "Priority",
              categoryNameEn: "Priority",
              categoryNameAr: "الأولوية",
              categoryNameNl: "Voorrang",
              categoryNameFr: "Priorité",
              categoryCode: "PRIORITY",
              isCorrect: false,
            },
          ],
        },
      });
    });

    render(<ExamResultsPageContent />);
    await screen.findByTestId("official-exam-result-card");
    fireEvent.click(screen.getByTestId("official-exam-result-header"));

    expect(await screen.findByText("الإجابة العربية المختارة")).toBeVisible();
    expect(screen.getByText("الإجابة العربية الصحيحة")).toBeVisible();
    expect(screen.getByText("الشرح العربي المحفوظ")).toBeVisible();
    expect(screen.queryByText("English selected")).not.toBeInTheDocument();
  });
});

describe("theory exam history totals", () => {
  const attempt = (examId: number, status: string, passed: boolean) => ({
    examId,
    startedAt: "2026-08-04T10:00:00Z",
    completedAt: status === "COMPLETED" ? "2026-08-04T10:10:00Z" : null,
    status,
    scorePercentage: passed ? 90 : 0,
    totalQuestions: 50,
    correctAnswers: passed ? 45 : 0,
    passed,
  });
  const header = async (label: string) =>
    (await screen.findByText(label)).parentElement?.querySelector("p")?.textContent;

  beforeEach(() => {
    jest.clearAllMocks();
    mockRandomSignExamId = null;
    mockedRandomHistory.mockResolvedValue({ totalSessions: 0, sessions: [] });
    mockedSignHistory.mockResolvedValue({ totalResults: 0, results: [] });
  });

  it("counts completed exams only, not abandoned or expired attempts", async () => {
    const exams = [
      attempt(3, "ABANDONED", false),
      attempt(2, "EXPIRED", false),
      attempt(1, "COMPLETED", true),
    ];
    mockedApiGet.mockResolvedValue({ data: { totalExams: exams.length, exams } });
    render(<ExamResultsPageContent />);

    expect(await header("user_sidebar.exam_total_taken")).toBe("1");
    expect(await header("progress.pass_rate")).toBe("100%");
  });

  it("shows no pass rate before any exam is completed", async () => {
    const exams = [attempt(1, "ABANDONED", false)];
    mockedApiGet.mockResolvedValue({ data: { totalExams: 1, exams } });
    render(<ExamResultsPageContent />);

    expect(await header("user_sidebar.exam_total_taken")).toBe("0");
    expect(await header("progress.pass_rate")).toBe("—");
  });
});
