import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AdminQuizzesPage from "./page";
import { apiClient } from "@/lib/api";

let mockSearchParams = new URLSearchParams();

jest.mock("next/navigation", () => ({
  useSearchParams: () => mockSearchParams,
  usePathname: () => "/admin/quizzes",
}));

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ alt, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt ?? ""} {...props} />
  ),
}));

jest.mock("@/hooks/use-localized-router", () => ({
  useLocalizedRouter: () => ({ replace: jest.fn() }),
}));

jest.mock("@/contexts/language-context", () => ({
  useLanguage: () => ({ t: (key: string) => key, language: "en" }),
}));

jest.mock("@/components/localized-link", () => ({
  __esModule: true,
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={String(href)} {...props}>
      {children}
    </a>
  ),
}));

jest.mock("@/components/admin/AdminPageHeader", () => ({
  __esModule: true,
  default: ({
    title,
    actions,
  }: {
    title: string;
    actions: React.ReactNode;
  }) => (
    <header>
      <h1>{title}</h1>
      {actions}
    </header>
  ),
}));

jest.mock("@/lib/api", () => ({
  apiClient: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
  isServiceUnavailable: () => false,
  logApiError: jest.fn(),
}));

const mockedGet = apiClient.get as jest.Mock;
const question = {
  id: 7,
  categoryCode: "TH01",
  categoryNameEn: "Priority and intersections",
  difficultyLevel: "MEDIUM",
  questionType: "MULTIPLE_CHOICE",
  questionEn: "Question",
  questionAr: "سؤال",
  questionNl: "Vraag",
  questionFr: "Question",
  explanationEn: "Explanation",
  explanationAr: null,
  explanationNl: "Uitleg",
  explanationFr: "Explication",
  contentImageUrl: null,
  isActive: true,
  optionsCount: 2,
  options: [],
  isReferenced: false,
  createdAt: "2026-08-05T10:00:00Z",
  updatedAt: "2026-08-05T10:00:00Z",
};

describe("Admin quiz quality controls", () => {
  beforeEach(() => {
    mockSearchParams = new URLSearchParams();
    mockedGet.mockReset();
    mockedGet.mockImplementation((url: string) => {
      if (url === "/admin/quiz/bank-health")
        return Promise.resolve({
          data: {
            generatedAt: "2026-08-24T00:00:00Z",
            summary: {
              totalQuestions: 1,
              activeQuestions: 1,
              inactiveQuestions: 0,
              publishedQuestions: 1,
              eligibleAllLocales: 1,
              translationGapQuestions: 0,
              explanationGapQuestions: 0,
              invalidQuestions: 0,
              underrepresentedCategories: 1,
              overrepresentedCategories: 0,
            },
            locales: [],
            categories: [],
            questionsNeedingReview: [],
            rarelyExposedQuestions: [],
            heavilyExposedQuestions: [],
          },
        });
      if (url === "/admin/quiz/categories")
        return Promise.resolve({
          data: [
            {
              code: "TH01",
              nameEn: "Priority and intersections",
              nameAr: "الأولوية والتقاطعات",
              nameNl: "Voorrang en kruispunten",
              nameFr: "Priorité et carrefours",
            },
          ],
        });
      if (url.includes("correct-answer-distribution")) {
        return Promise.resolve({
          data: {
            total: 1,
            positions: [
              { label: "A", count: 1, percentage: 100 },
              { label: "B", count: 0, percentage: 0 },
              { label: "C", count: 0, percentage: 0 },
            ],
          },
        });
      }
      return Promise.resolve({
        data: {
          items: [question],
          page: 0,
          size: 20,
          totalItems: 1,
          totalPages: 1,
        },
      });
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it("shows read-only distribution without shuffle controls or technical category codes", async () => {
    render(<AdminQuizzesPage />);

    expect(
      await screen.findByText("admin.quizzes.distribution_title"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/shuffle/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(await screen.findAllByText("Priority and intersections")).not.toHaveLength(0);
    expect(screen.queryByText("TH01")).not.toBeInTheDocument();
    expect(screen.queryByTestId("theory-bank-health")).not.toBeInTheDocument();
  });

  it("gives every icon-only control an accessible name and sortable headers a state", async () => {
    render(<AdminQuizzesPage />);
    await screen.findAllByText("Priority and intersections");

    const expand = screen.getByRole("button", { name: "admin.quizzes.expand" });
    expect(expand).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("link", { name: "admin.quizzes.edit" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "admin.quizzes.delete" })).toBeInTheDocument();

    fireEvent.click(expand);
    expect(screen.getByRole("button", { name: "admin.quizzes.collapse" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    const header = screen.getByRole("columnheader", { name: /admin\.quizzes\.col_difficulty/ });
    expect(header).toHaveAttribute("aria-sort", "none");
    fireEvent.keyDown(header, { key: "Enter" });
    await waitFor(() => expect(header).toHaveAttribute("aria-sort", "ascending"));
  });

  it("keeps the rows and shows an alert when a refresh fails", async () => {
    render(<AdminQuizzesPage />);
    await screen.findAllByText("Priority and intersections");

    mockedGet.mockImplementation((url: string) =>
      url.includes("questions") && !url.includes("distribution")
        ? Promise.reject(new Error("boom"))
        : Promise.resolve({ data: [] }),
    );
    fireEvent.click(screen.getByRole("columnheader", { name: /admin\.quizzes\.col_question/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent("admin.quizzes.fetch_error");
    expect(screen.getAllByText("Priority and intersections").length).toBeGreaterThan(0);
  });

  it("ignores invalid page, size and sort values from the URL", async () => {
    mockSearchParams = new URLSearchParams(
      "page=-4&size=100000&sortField=passwordHash&sortDir=sideways",
    );
    render(<AdminQuizzesPage />);
    await screen.findAllByText("Priority and intersections");

    const listCall = mockedGet.mock.calls.find(([url]) => String(url).endsWith("/questions"));
    expect(listCall?.[1]).toEqual(expect.objectContaining({ page: 0, size: 20, sort: "createdAt,desc" }));
  });
});
