import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AdminUsersPage from "./page";
import apiClient from "@/lib/api";

jest.mock("@/contexts/language-context", () => {
  // Match the provider's stable translation callback: a new function on every
  // render retriggers the page's fetch effect and keeps it in a loading loop.
  const t = (key: string) => key;
  return { useLanguage: () => ({ t, language: "en" }) };
});

jest.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: { username: "admin" } }),
}));

jest.mock("@/components/localized-link", () => ({
  __esModule: true,
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={String(href)} {...props}>{children}</a>
  ),
}));

jest.mock("@/components/admin/AdminPageHeader", () => ({
  __esModule: true,
  default: ({ title, actions }: { title: string; actions: React.ReactNode }) => (
    <header><h1>{title}</h1>{actions}</header>
  ),
}));

jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
    open ? <div>{children}</div> : null,
  DialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
  DialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
}));

jest.mock("@/lib/api", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn() },
  getApiErrorMessage: (error: unknown, fallback: string) =>
    error instanceof Error && error.message ? error.message : fallback,
  isServiceUnavailable: () => false,
  logApiError: jest.fn(),
}));

const mockedGet = apiClient.get as jest.Mock;
const mockedPost = apiClient.post as jest.Mock;
const mockedPut = apiClient.put as jest.Mock;

describe("Admin user creation", () => {
  beforeEach(() => {
    mockedGet.mockReset();
    mockedPost.mockReset();
    mockedGet.mockImplementation((url: string) =>
      Promise.resolve({
        data: url.endsWith("/summary")
          ? { total: 0, active: 0, locked: 0, inactive: 0, newThisWeek: 0, newSince: "" }
          : { users: [], total: 0, page: 0, size: 20, totalPages: 0 },
      }),
    );
    mockedPost.mockResolvedValue({ data: { id: 1 } });
  });

  it("submits every required account and permission field", async () => {
    render(<AdminUsersPage />);
    await screen.findByRole("heading", { name: "admin.users.title" });

    fireEvent.click(screen.getByRole("button", { name: "admin.users.create" }));
    fireEvent.change(screen.getByLabelText("admin.users.first_name"), { target: { value: "Ada" } });
    fireEvent.change(screen.getByLabelText("admin.users.last_name"), { target: { value: "Lovelace" } });
    fireEvent.change(screen.getByLabelText("admin.users.email"), { target: { value: "ada@example.com" } });
    fireEvent.change(screen.getByLabelText("admin.users.username"), { target: { value: "ada_admin" } });
    fireEvent.change(screen.getByLabelText("admin.users.password"), { target: { value: "Strong#Pass1" } });
    fireEvent.change(screen.getByLabelText("admin.users.col_role"), { target: { value: "MODERATOR" } });
    fireEvent.click(screen.getByText("admin.users.email_verified"));
    fireEvent.click(screen.getAllByRole("button", { name: "admin.users.create" }).at(-1)!);

    await waitFor(() => expect(mockedPost).toHaveBeenCalledTimes(1));
    expect(mockedPost).toHaveBeenCalledWith(
      "/admin/users",
      expect.objectContaining({
        firstName: "Ada",
        lastName: "Lovelace",
        role: "MODERATOR",
        emailVerified: true,
        isActive: true,
      }),
    );
  });

  it("links real learners to their user-specific learning profile only", async () => {
    mockedGet.mockImplementation((url: string) =>
      Promise.resolve({
        data: url.endsWith("/summary")
          ? { total: 2, active: 2, locked: 0, inactive: 0, newThisWeek: 0, newSince: "" }
          : {
              users: [
                { id: 42, username: "learner", email: "learner@test.local", fullName: "Learner", role: "USER", isActive: true, isLocked: false, createdAt: "2026-08-20T10:00:00Z" },
                { id: 1, username: "admin", email: "admin@test.local", fullName: "Admin", role: "ADMIN", isActive: true, isLocked: false, createdAt: "2026-08-20T10:00:00Z" },
              ],
              total: 2,
              page: 0,
              size: 20,
              totalPages: 1,
            },
      }),
    );

    render(<AdminUsersPage />);

    await waitFor(() => {
      const profileLinks = screen.getAllByRole("link", {
        name: "admin.users.learning_profile",
      });
      expect(profileLinks).toHaveLength(1);
      expect(profileLinks[0]).toHaveAttribute(
        "href",
        "/admin/users/42/learning",
      );
    });
    expect(mockedGet).toHaveBeenCalledTimes(2);
  });

  it("clears the typed password when the dialog is cancelled", async () => {
    render(<AdminUsersPage />);
    await screen.findByRole("heading", { name: "admin.users.title" });

    fireEvent.click(screen.getByRole("button", { name: "admin.users.create" }));
    fireEvent.change(screen.getByLabelText("admin.users.password"), { target: { value: "Secret#123" } });
    fireEvent.click(screen.getByRole("button", { name: "common.cancel" }));

    fireEvent.click(screen.getByRole("button", { name: "admin.users.create" }));
    expect(screen.getByLabelText("admin.users.password")).toHaveValue("");
  });

  it("shows the server's reason when a role change is refused", async () => {
    mockedGet.mockImplementation((url: string) =>
      Promise.resolve({
        data: url.endsWith("/summary")
          ? { total: 2, active: 2, locked: 0, inactive: 0, newThisWeek: 0, newSince: "" }
          : {
              users: [
                { id: 7, username: "boss", email: "boss@test.local", fullName: "Boss", role: "ADMIN", isActive: true, isLocked: false, createdAt: "2026-08-20T10:00:00Z" },
              ],
              total: 1,
              page: 0,
              size: 20,
              totalPages: 1,
            },
      }),
    );
    mockedPut.mockRejectedValueOnce(new Error("At least one administrator must remain."));
    jest.spyOn(window, "confirm").mockReturnValue(true);

    render(<AdminUsersPage />);
    const select = await screen.findByLabelText("admin.users.col_role: Boss");
    fireEvent.change(select, { target: { value: "USER" } });

    expect(await screen.findByRole("alert")).toHaveTextContent("At least one administrator must remain.");
    fireEvent.click(screen.getByRole("button", { name: "common.close" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps the email and username left-to-right", async () => {
    mockedGet.mockImplementation((url: string) =>
      Promise.resolve({
        data: url.endsWith("/summary")
          ? { total: 1, active: 1, locked: 0, inactive: 0, newThisWeek: 0, newSince: "" }
          : {
              users: [
                { id: 8, username: "learner8", email: "learner8@test.local", fullName: "Learner", role: "USER", isActive: true, isLocked: false, createdAt: "2026-08-20T10:00:00Z" },
              ],
              total: 1, page: 0, size: 20, totalPages: 1,
            },
      }),
    );
    render(<AdminUsersPage />);
    expect(await screen.findByText("@learner8")).toHaveAttribute("dir", "ltr");
    expect(screen.getByText("learner8@test.local")).toHaveAttribute("dir", "ltr");
  });
});
