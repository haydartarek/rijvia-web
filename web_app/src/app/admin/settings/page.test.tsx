import { fireEvent, render, screen } from "@testing-library/react";
import AdminSettingsPage from "./page";

const get = jest.fn();
const put = jest.fn();

jest.mock("@/lib/api", () => ({
  __esModule: true,
  default: {
    get: (...args: unknown[]) => get(...args),
    put: (...args: unknown[]) => put(...args),
  },
  isServiceUnavailable: () => false,
  logApiError: jest.fn(),
}));

jest.mock("@/contexts/language-context", () => {
  const t = (key: string) => key;
  return { useLanguage: () => ({ t, language: "en", isRTL: false }) };
});

describe("AdminSettingsPage", () => {
  beforeEach(() => jest.clearAllMocks());

  it("offers no Save after a failed load, so defaults cannot overwrite the settings", async () => {
    get.mockRejectedValue(new Error("boom"));
    render(<AdminSettingsPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "admin.settings_page.load_error",
    );
    expect(
      screen.queryByRole("button", { name: "admin.settings_page.save" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "common.retry" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(2);
    expect(put).not.toHaveBeenCalled();
  });
});
