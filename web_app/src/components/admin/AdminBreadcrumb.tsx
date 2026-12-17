"use client";

import Link from "@/components/localized-link";
import { ChevronRight, ChevronLeft, Home } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { getBreadcrumbTrail } from "@/lib/admin-routes";
import { useRoutePathname } from "@/hooks/use-route-pathname";

export default function AdminBreadcrumb() {
  const pathname = useRoutePathname();
  const { t, isRTL } = useLanguage();

  const trail = getBreadcrumbTrail(pathname, t);

  if (trail.length <= 1) return null;

  const Separator = isRTL ? ChevronLeft : ChevronRight;

  return (
    <nav
      aria-label={t("common.breadcrumb")}
      dir={isRTL ? "rtl" : "ltr"}
      className="mb-6"
    >
      <ol className="flex max-w-full flex-wrap items-center gap-1 rounded-2xl border border-border/50 bg-card px-3 py-2 shadow-sm sm:inline-flex sm:flex-nowrap sm:px-4">
        {trail.map((segment, idx) => (
          <li
            key={`${segment.href ?? segment.label}-${idx}`}
            className="flex min-w-0 items-center gap-1"
          >
            {idx > 0 && (
              <Separator className="h-3 w-3 text-muted-foreground/40 flex-shrink-0 mx-0.5" />
            )}
            {segment.isCurrentPage ? (
              <span
                aria-current="page"
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary truncate max-w-[200px]"
              >
                {segment.label}
              </span>
            ) : segment.href && idx === 0 ? (
              <Link
                href={segment.href}
                className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <Home className="h-3.5 w-3.5 flex-shrink-0" />
                <span className="truncate max-w-[120px]">{segment.label}</span>
              </Link>
            ) : segment.href ? (
              <Link
                href={segment.href}
                className="inline-flex items-center rounded-xl px-2 py-1 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground truncate max-w-[150px]"
              >
                {segment.label}
              </Link>
            ) : (
              <span className="inline-flex items-center rounded-xl px-2 py-1 text-xs font-medium text-muted-foreground truncate max-w-[150px]">
                {segment.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
