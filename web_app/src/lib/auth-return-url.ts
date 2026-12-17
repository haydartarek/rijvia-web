import type { Language } from "@/lib/constants";
import { getLocaleFromPathname, localizeHref } from "@/lib/i18n-routing";

// Browsers read "\" as "/" and drop tabs and newlines, so "/\host" leaves the site.
export function isSafeInternalPath(
  value: string | null | undefined,
): value is string {
  return (
    !!value &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !/[\\\t\r\n]/.test(value)
  );
}

const AUTH_PAGES = new Set([
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
]);

export function validateReturnUrl(returnUrl: string | null): string | undefined {
  if (!isSafeInternalPath(returnUrl)) return undefined;
  const path = returnUrl.split(/[?#]/)[0];
  if (AUTH_PAGES.has(getLocaleFromPathname(path).pathname)) return undefined;
  return returnUrl;
}

export function buildLearningLoginHref(
  returnPath: string,
  language: Language,
): string {
  const localizedLogin = localizeHref("/login", language);
  const localizedReturnPath = localizeHref(returnPath, language);
  const params = new URLSearchParams({ returnUrl: localizedReturnPath });
  return `${localizedLogin}?${params.toString()}`;
}

export function buildAuthSwitchHref(
  authPath: "/login" | "/register",
  returnPath: string | undefined,
  language: Language,
): string {
  const localizedAuthPath = localizeHref(authPath, language);
  if (!returnPath) return localizedAuthPath;
  const params = new URLSearchParams({ returnUrl: returnPath });
  return `${localizedAuthPath}?${params.toString()}`;
}

export type AuthEntryPage = "/login" | "/register" | "/forgot-password";

// A way into sign in, register or password recovery that remembers the page the
// visitor was on, so signing in brings them back to it. Between those pages the
// address already being carried is kept.
export function buildAuthPageHref(
  target: AuthEntryPage,
  current: { pathname: string; search: string; hash: string },
  language?: Language,
): string {
  const route = getLocaleFromPathname(current.pathname);
  const page = localizeHref(target, language ?? route.locale);
  let returnUrl: string | undefined;
  if (AUTH_PAGES.has(route.pathname)) {
    returnUrl = validateReturnUrl(new URLSearchParams(current.search).get("returnUrl"));
  } else if (route.pathname !== "/" && route.pathname !== "/unauthorized") {
    returnUrl = validateReturnUrl(`${current.pathname}${current.search}${current.hash}`);
  }
  return returnUrl ? `${page}?${new URLSearchParams({ returnUrl })}` : page;
}
