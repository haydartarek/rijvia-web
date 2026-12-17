"use client";

import NextLink, { type LinkProps } from "next/link";
import {
  useReducer,
  useSyncExternalStore,
  type AnchorHTMLAttributes,
  type ReactNode,
} from "react";
import { useOptionalLanguage } from "@/contexts/language-context";
import { buildAuthPageHref, type AuthEntryPage } from "@/lib/auth-return-url";
import { getLocaleFromPathname, localizeHref } from "@/lib/i18n-routing";

type LocalizedLinkProps = LinkProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof LinkProps> & {
    children: ReactNode;
  };

const AUTH_ENTRY_PAGES: readonly string[] = ["/login", "/register", "/forgot-password"];

const subscribeToHistory = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};

// A plain link to sign in or register carries the current page, so the visitor
// comes back to it. The server cannot know the query or hash, so the address is
// read in the browser: on each render and again just before the link is used.
function AuthEntryLink({
  target,
  onPointerDown,
  onFocus,
  ...props
}: Omit<LocalizedLinkProps, "href"> & { target: AuthEntryPage }) {
  const language = useOptionalLanguage();
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  const href = useSyncExternalStore(
    subscribeToHistory,
    () => buildAuthPageHref(target, window.location, language),
    () => localizeHref(target, language),
  );

  return (
    <NextLink
      {...props}
      href={href}
      onPointerDown={(event) => {
        refresh();
        onPointerDown?.(event);
      }}
      onFocus={(event) => {
        refresh();
        onFocus?.(event);
      }}
    />
  );
}

export default function LocalizedLink({
  href,
  ...props
}: LocalizedLinkProps) {
  const language = useOptionalLanguage();
  if (typeof href === "string" && href.startsWith("/") && !/[?#]/.test(href)) {
    const target = getLocaleFromPathname(href).pathname;
    if (AUTH_ENTRY_PAGES.includes(target)) {
      return <AuthEntryLink {...props} target={target as AuthEntryPage} />;
    }
  }
  const localizedHref =
    typeof href === "string"
      ? localizeHref(href, language)
      : {
          ...href,
          pathname:
            typeof href.pathname === "string"
              ? localizeHref(href.pathname, language)
              : href.pathname,
        };

  return <NextLink href={localizedHref} {...props} />;
}
