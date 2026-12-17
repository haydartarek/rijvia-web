"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

/**
 * Shows new exam content from its start: a new screen, the next question, or a
 * result that replaces the questions without a route change. Scrolls when the
 * component mounts and whenever `key` changes, never on other re-renders, so
 * choosing an answer keeps the reader where they are.
 */
export function useScrollToTop(key: unknown = null, enabled = true) {
  useLayoutEffect(() => {
    if (enabled) window.scrollTo({ top: 0, behavior: "instant" });
  }, [key, enabled]);
}

/**
 * For sections that swap on one route (?section=…). Next keeps the scroll
 * position there, so the next section would open half way down. The first render
 * and Back/Forward are left to the browser.
 */
export function useScrollToTopOnSectionChange(section: string, search: string) {
  const previous = useRef(section);
  const fromHistory = useRef(false);

  useEffect(() => {
    const onPopState = () => {
      fromHistory.current = true;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useLayoutEffect(() => {
    const changed = previous.current !== section;
    previous.current = section;
    if (changed && !fromHistory.current) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    fromHistory.current = false;
  }, [section, search]);
}
