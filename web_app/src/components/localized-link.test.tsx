import { fireEvent, render, screen } from "@testing-library/react";
import LocalizedLink from "./localized-link";

jest.mock("@/contexts/language-context", () => ({
  useOptionalLanguage: () => "ar",
}));

describe("LocalizedLink to sign in", () => {
  afterEach(() => window.history.pushState({}, "", "/"));

  const href = () => screen.getByRole("link").getAttribute("href");

  it("remembers the page the visitor is on", () => {
    window.history.pushState({}, "", "/ar/traffic-signs/A11");
    render(<LocalizedLink href="/login">sign in</LocalizedLink>);

    expect(href()).toBe("/ar/login?returnUrl=%2Far%2Ftraffic-signs%2FA11");
  });

  it("picks up a changed query just before it is used", () => {
    window.history.pushState({}, "", "/ar/exam");
    render(<LocalizedLink href="/register">join</LocalizedLink>);
    window.history.pushState({}, "", "/ar/exam?category=C");

    fireEvent.pointerDown(screen.getByRole("link"));

    expect(href()).toBe("/ar/register?returnUrl=%2Far%2Fexam%3Fcategory%3DC");
  });

  it("leaves other links and explicit return addresses alone", () => {
    window.history.pushState({}, "", "/ar/faq");
    render(<LocalizedLink href="/login?returnUrl=%2Fplans">plans</LocalizedLink>);

    expect(href()).toBe("/ar/login?returnUrl=%2Fplans");
  });
});
