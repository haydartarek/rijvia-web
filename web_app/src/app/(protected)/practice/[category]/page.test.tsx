import { render, screen } from "@testing-library/react";
import PracticeCategoryPage from "./page";

const get = jest.fn();
const getAllSignProgress = jest.fn();

jest.mock("next/navigation", () => ({ useParams: () => ({ category: "A" }) }));
jest.mock("@/hooks/use-localized-router", () => ({
  useLocalizedRouter: () => ({ push: jest.fn() }),
}));
jest.mock("@/contexts/language-context", () => {
  const t = (key: string) => key;
  return { useLanguage: () => ({ t, language: "en" }) };
});
jest.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ isAuthenticated: true }),
}));
jest.mock("@/components/localized-link", () => ({
  __esModule: true,
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));
jest.mock("@/components/traffic-signs/sign-image", () => ({ SignImage: () => null }));
jest.mock("@/lib/api", () => ({
  __esModule: true,
  default: { get: (...args: unknown[]) => get(...args) },
  isServiceUnavailable: () => false,
  logApiError: jest.fn(),
}));
jest.mock("@/services", () => ({
  getAllSignProgress: () => getAllSignProgress(),
}));

const sign = {
  id: 1,
  signCode: "A1a",
  routeCode: "A1a",
  categoryCode: "A",
  nameEn: "Dangerous bend",
};

describe("PracticeCategoryPage", () => {
  beforeEach(() => jest.clearAllMocks());

  it("shows no best score for a sign that was never practised", async () => {
    get.mockResolvedValue({ data: [sign] });
    // The backend sends null, not a missing field.
    getAllSignProgress.mockResolvedValue([
      { routeCode: "A1a", signCode: "A1a", practiceBestScorePct: null },
    ]);
    render(<PracticeCategoryPage />);

    expect(await screen.findByText("Dangerous bend")).toBeInTheDocument();
    expect(screen.queryByText("practice.signs.best_score")).not.toBeInTheDocument();
  });

  it("shows only the error, not an empty category, when loading fails", async () => {
    get.mockRejectedValue(new Error("boom"));
    getAllSignProgress.mockResolvedValue([]);
    render(<PracticeCategoryPage />);

    expect(await screen.findByText("common.load_error")).toBeInTheDocument();
    expect(screen.queryByText("practice.signs.none")).not.toBeInTheDocument();
  });
});
