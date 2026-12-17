import {
  buildAuthSwitchHref,
  buildLearningLoginHref,
  buildAuthPageHref,
  validateReturnUrl,
} from "@/lib/auth-return-url";

describe("learning action return URLs", () => {
  it("preserves localized learning routes", () => {
    expect(buildLearningLoginHref("/exam", "en")).toBe(
      "/login?returnUrl=%2Fexam",
    );
    expect(buildLearningLoginHref("/practice/random", "fr")).toBe(
      "/fr/login?returnUrl=%2Ffr%2Fpractice%2Frandom",
    );
    expect(buildLearningLoginHref("/practice/danger", "ar")).toBe(
      "/ar/login?returnUrl=%2Far%2Fpractice%2Fdanger",
    );
  });

  it("rejects external return URLs", () => {
    expect(validateReturnUrl("https://example.com")).toBeUndefined();
    expect(validateReturnUrl("//example.com")).toBeUndefined();
    expect(validateReturnUrl("/exam")).toBe("/exam");
  });

  it("rejects paths a browser would read as another site", () => {
    expect(validateReturnUrl("/\\example.com")).toBeUndefined();
    expect(validateReturnUrl("/\t/example.com")).toBeUndefined();
    expect(validateReturnUrl("/\n/example.com")).toBeUndefined();
    expect(validateReturnUrl("/\r/example.com")).toBeUndefined();
  });

  it("keeps the return route while switching auth forms", () => {
    expect(buildAuthSwitchHref("/register", "/nl/exam", "nl")).toBe(
      "/nl/register?returnUrl=%2Fnl%2Fexam",
    );
  });
});

describe("return address of the sign-in and register links", () => {
  const at = (pathname: string, search = "", hash = "") => ({ pathname, search, hash });
  const login = (...args: Parameters<typeof at>) => buildAuthPageHref("/login", at(...args));

  it("returns to the page the visitor was on, in its language", () => {
    expect(login("/traffic-signs/A11/practice")).toBe(
      "/login?returnUrl=%2Ftraffic-signs%2FA11%2Fpractice",
    );
    expect(login("/ar/traffic-signs/A11/exam/1")).toBe(
      "/ar/login?returnUrl=%2Far%2Ftraffic-signs%2FA11%2Fexam%2F1",
    );
    expect(buildAuthPageHref("/register", at("/fr/lessons/les-1", "?page=2", "#top"))).toBe(
      "/fr/register?returnUrl=%2Ffr%2Flessons%2Fles-1%3Fpage%3D2%23top",
    );
  });

  it("keeps the address already being carried between the sign-in pages", () => {
    expect(buildAuthPageHref("/register", at("/login", "?returnUrl=%2Fplans"))).toBe(
      "/register?returnUrl=%2Fplans",
    );
    expect(buildAuthPageHref("/login", at("/nl/forgot-password", "?returnUrl=%2Fnl%2Fexam"))).toBe(
      "/nl/login?returnUrl=%2Fnl%2Fexam",
    );
  });

  it("adds no return address on the home page or for an unsafe or sign-in address", () => {
    expect(login("/")).toBe("/login");
    expect(login("/nl")).toBe("/nl/login");
    expect(login("/unauthorized")).toBe("/login");
    expect(login("/ar/reset-password", "?token=abc")).toBe("/ar/login");
    expect(login("//evil.example")).toBe("/login");
    expect(login("/register", "?returnUrl=%2F%2Fevil.example")).toBe("/login");
  });

  it("never returns to a sign-in page, in any language", () => {
    for (const path of ["/ar/login", "/fr/register", "/forgot-password", "/nl/reset-password?token=a", "/login?x=1"]) {
      expect(validateReturnUrl(path)).toBeUndefined();
    }
    expect(validateReturnUrl("/ar/exam?category=C")).toBe("/ar/exam?category=C");
  });
});
