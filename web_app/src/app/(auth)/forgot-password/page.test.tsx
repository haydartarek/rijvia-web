import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ForgotPasswordPage from "./page";
import { apiClient } from "@/lib/api";

let mockLanguage = "en";

jest.mock("@/contexts/language-context", () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: mockLanguage,
    isRTL: mockLanguage === "ar",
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

jest.mock("@/components/auth/auth-page-frame", () => ({
  AuthPageFrame: ({
    title,
    subtitle,
    children,
  }: {
    title?: string;
    subtitle?: string;
    children: React.ReactNode;
  }) => (
    <div>
      <h1>{title}</h1>
      {subtitle ? <p data-testid="frame-subtitle">{subtitle}</p> : null}
      {children}
    </div>
  ),
}));

jest.mock("@/components/auth/auth-showcase-panel", () => ({
  AuthShowcasePanel: () => null,
}));

jest.mock("@/lib/api", () => ({
  apiClient: { post: jest.fn() },
}));

const mockedPost = apiClient.post as jest.Mock;

function submit(email: string) {
  fireEvent.change(document.getElementById("email")!, { target: { value: email } });
  fireEvent.submit(document.getElementById("email")!.closest("form")!);
}

describe("forgot password page", () => {
  beforeEach(() => {
    mockedPost.mockReset();
    mockedPost.mockResolvedValue({ data: {} });
    mockLanguage = "en";
  });

  it.each(["en", "nl", "fr", "ar"])(
    "sends the %s site language so the reset email is localized",
    async (language) => {
      mockLanguage = language;
      render(<ForgotPasswordPage />);

      submit("driver@example.com");

      await waitFor(() =>
        expect(mockedPost).toHaveBeenCalledWith("/auth/forgot-password", {
          email: "driver@example.com",
          language,
        }),
      );
    },
  );

  it("shows the inbox message once after the request, not in the subtitle as well", async () => {
    render(<ForgotPasswordPage />);

    submit("driver@example.com");

    expect(await screen.findAllByText("auth.forgot_password_success_desc")).toHaveLength(1);
    expect(screen.getByRole("heading", { name: "auth.forgot_password_success_title" })).toBeInTheDocument();
    expect(screen.queryByTestId("frame-subtitle")).not.toBeInTheDocument();
  });

  it.each([undefined, 429, 500])(
    "does not claim an email was sent when the request fails (%s)",
    async (status) => {
      mockedPost.mockRejectedValue({ response: status ? { status } : undefined });
      render(<ForgotPasswordPage />);

      submit("driver@example.com");

      expect(await screen.findByRole("alert")).toHaveTextContent("common.error_desc");
      expect(screen.queryByText("auth.forgot_password_success_desc")).not.toBeInTheDocument();
    },
  );

  it("answers an unknown account like success", async () => {
    mockedPost.mockRejectedValue({ response: { status: 404 } });
    render(<ForgotPasswordPage />);

    submit("driver@example.com");

    expect(await screen.findByText("auth.forgot_password_success_desc")).toBeInTheDocument();
  });

  it("does not call the API for an invalid email and keeps the alert on one column", async () => {
    render(<ForgotPasswordPage />);

    submit("not-an-email");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveClass("grid-cols-1");
    expect(mockedPost).not.toHaveBeenCalled();
  });
});
