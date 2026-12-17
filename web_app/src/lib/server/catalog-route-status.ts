import { getPublicBackendApiUrl } from "@/lib/server/public-catalog";

// New lessons and signs are published from the CMS, so a cached "missing" answer
// must not last long. Existing entries are re-checked at the same rhythm.
const CATALOG_REVALIDATE_SECONDS = 5 * 60;

// /lessons/<id>, /traffic-signs/<code> and the sign's own /exam[/N] and /practice
// pages. "favorites" is a real page under /traffic-signs, not a sign code.
const LESSON_ROUTE = /^\/lessons\/([^/]+)\/?$/;
const SIGN_ROUTE = /^\/traffic-signs\/([^/]+)(?:\/(?:exam(?:\/[^/]+)?|practice))?\/?$/;
const NON_SIGN_SEGMENTS = new Set(["favorites"]);

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function catalogApiPath(pathname: string): string | null {
  const lesson = pathname.match(LESSON_ROUTE);
  if (lesson) return `lessons/${encodeURIComponent(safeDecode(lesson[1]))}`;

  const sign = pathname.match(SIGN_ROUTE);
  if (sign && !NON_SIGN_SEGMENTS.has(sign[1])) {
    return `traffic-signs/${encodeURIComponent(safeDecode(sign[1]))}`;
  }
  return null;
}

/**
 * True only when the backend confirms (HTTP 404) that the lesson or traffic sign
 * in this public route does not exist, so the proxy can answer a real 404.
 *
 * Route-level not-found cannot do this: the page streams after its first bytes
 * and keeps HTTP 200 (a soft 404). A timeout, a 5xx or a backend that is down is
 * NOT "missing" and must never turn a real page into a 404.
 */
export async function isMissingCatalogEntry(pathname: string): Promise<boolean> {
  const apiPath = catalogApiPath(pathname);
  if (!apiPath) return false;

  try {
    const response = await fetch(`${getPublicBackendApiUrl()}/${apiPath}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: CATALOG_REVALIDATE_SECONDS },
    });
    return response.status === 404;
  } catch {
    return false;
  }
}
