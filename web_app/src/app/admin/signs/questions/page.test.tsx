import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AdminSignQuestionsPage from "./page";
import { apiClient } from "@/lib/api";

jest.mock("next/image", () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock("@/contexts/language-context", () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: "en",
    isRTL: false,
  }),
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

jest.mock("@/lib/api", () => ({
  apiClient: { get: jest.fn() },
  isServiceUnavailable: () => false,
  logApiError: jest.fn(),
}));

const mockedGet = apiClient.get as jest.Mock;

const signs = [
  { id: 1, signCode: "A1a", category: "DANGER", imagePath: "", nameEn: "Bend", nameAr: "", nameNl: "", nameFr: "" },
  { id: 2, signCode: "B1", category: "PRIORITY", imagePath: "", nameEn: "Give way", nameAr: "", nameNl: "", nameFr: "" },
];

const details: Record<string, unknown> = {
  A1a: {
    ...signs[0],
    questions: [
      { id: 10, questionRef: "A1a_Q1", difficulty: "EASY", questionEn: "What does this bend sign mean?", questionAr: "", questionNl: "", questionFr: "" },
      { id: 11, questionRef: "A1a_Q2", difficulty: "HARD", questionEn: "How should you approach the bend?", questionAr: "", questionNl: "", questionFr: "" },
    ],
  },
  B1: {
    ...signs[1],
    questions: [
      { id: 20, questionRef: "B1_Q1", difficulty: "MEDIUM", questionEn: "Who has priority here?", questionAr: "", questionNl: "", questionFr: "" },
    ],
  },
};

describe("admin sign questions page", () => {
  beforeEach(() => {
    mockedGet.mockReset();
    mockedGet.mockImplementation((url: string) =>
      url === "/admin/sign-quiz/signs/questions"
        ? Promise.resolve({ data: Object.values(details) })
        : Promise.reject(new Error("unexpected request " + url)),
    );
  });

  it("lists the questions of every traffic sign in one table", async () => {
    render(<AdminSignQuestionsPage />);

    await screen.findByText("What does this bend sign mean?");
    // One request for the whole bank, not one per sign.
    expect(mockedGet).toHaveBeenCalledTimes(1);

    expect(await screen.findByText("What does this bend sign mean?")).toBeInTheDocument();
    expect(screen.getByText("How should you approach the bend?")).toBeInTheDocument();
    expect(screen.getByText("Who has priority here?")).toBeInTheDocument();
    expect(mockedGet).toHaveBeenCalledWith("/admin/sign-quiz/signs/questions");
  });

  it("shows the category label, not the backend enum name, and offers it in the filter", async () => {
    render(<AdminSignQuestionsPage />);

    await screen.findByText("Who has priority here?");

    expect(screen.getAllByText("Danger Signs").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Priority Signs").length).toBeGreaterThan(0);
    expect(screen.queryByText("DANGER")).not.toBeInTheDocument();
    expect(screen.queryByText("PRIORITY")).not.toBeInTheDocument();

    const options = Array.from(
      document.getElementById("admin-sign-questions-category-filter")!.querySelectorAll("option"),
    ).map((option) => option.textContent);
    expect(options).toEqual(expect.arrayContaining(["Danger Signs", "Priority Signs"]));
  });

  it("links each row to the existing sign question editor and returns to this page", async () => {
    render(<AdminSignQuestionsPage />);

    await screen.findByText("Who has priority here?");

    const links = screen.getAllByRole("link", { name: "admin.signs.edit_question" });

    expect(links[0]).toHaveAttribute(
      "href",
      "/admin/signs/A1a/questions/A1a_Q1/edit?returnTo=%2Fadmin%2Fsigns%2Fquestions",
    );
  });

  it("filters by difficulty, category and search text", async () => {
    render(<AdminSignQuestionsPage />);

    await screen.findByText("Who has priority here?");

    fireEvent.change(document.getElementById("admin-sign-questions-difficulty-filter")!, {
      target: { value: "HARD" },
    });

    await waitFor(() => {
      expect(screen.queryByText("Who has priority here?")).not.toBeInTheDocument();
    });
    expect(screen.getByText("How should you approach the bend?")).toBeInTheDocument();

    fireEvent.change(document.getElementById("admin-sign-questions-difficulty-filter")!, {
      target: { value: "" },
    });
    fireEvent.change(document.getElementById("admin-sign-questions-category-filter")!, {
      target: { value: "B" },
    });

    await waitFor(() => {
      expect(screen.queryByText("What does this bend sign mean?")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Who has priority here?")).toBeInTheDocument();

    fireEvent.change(document.getElementById("admin-sign-questions-category-filter")!, {
      target: { value: "" },
    });
    fireEvent.change(document.getElementById("admin-sign-questions-search")!, {
      target: { value: "b1_q1" },
    });

    await waitFor(() => {
      expect(screen.queryByText("What does this bend sign mean?")).not.toBeInTheDocument();
    });
    expect(screen.getByText("Who has priority here?")).toBeInTheDocument();
  });

  it("shows a retry state when the sign list cannot be loaded", async () => {
    mockedGet.mockReset();
    mockedGet.mockRejectedValue(new Error("boom"));

    render(<AdminSignQuestionsPage />);

    expect(await screen.findByText("admin.signs.questions_load_error")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "admin.signs.retry" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });
});
