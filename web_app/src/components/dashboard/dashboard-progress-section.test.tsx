import { render, screen } from "@testing-library/react";
import { DashboardProgressSection } from "./dashboard-progress-section";

jest.mock("@/contexts/language-context", () => {
  const t = (key: string) => key;
  return { useLanguage: () => ({ t, language: "en" }) };
});
jest.mock("@/components/localized-link", () => ({
  __esModule: true,
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
jest.mock("@/app/(protected)/analytics/error-patterns/page", () => ({
  ErrorPatternsContent: () => <p>error analysis</p>,
}));
jest.mock("@/app/(protected)/analytics/weak-areas/page", () => ({
  WeakAreasPageContent: () => <p>weak areas</p>,
}));
jest.mock("@/services/progressService", () => ({
  getOverallProgress: () => Promise.resolve({ weakSigns: [] }),
  getStudentIntelligence: () =>
    Promise.resolve({
      dataStatus: "NO_DATA",
      timingAnalytics: { answerTimingScope: "UNAVAILABLE" },
    }),
  getProgressByCategory: () => Promise.resolve({ categories: [] }),
  getTheoryQuestionCoverage: () =>
    Promise.resolve({ confidenceState: "LOW", categories: [] }),
  getTheoryTimeoutAnalysis: () => Promise.resolve({ items: [] }),
}));

describe("DashboardProgressSection", () => {
  const scrollIntoView = jest.fn();
  beforeEach(() => {
    scrollIntoView.mockClear();
    Element.prototype.scrollIntoView = scrollIntoView;
  });

  it("brings a requested analysis into view once the data is there", async () => {
    render(<DashboardProgressSection legacySection="error-patterns" />);

    expect(await screen.findByText("error analysis")).toBeInTheDocument();
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: "start" });
  });

  it("does not move the page when no analysis was requested", async () => {
    render(<DashboardProgressSection legacySection={null} />);

    expect(
      await screen.findByRole("button", { name: "analytics.error_patterns" }),
    ).toBeInTheDocument();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
