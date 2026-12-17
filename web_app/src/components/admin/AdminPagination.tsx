"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";
import { generatePageNumbers } from "@/lib/admin-list-params";
import { cn } from "@/lib/utils";

const NAV_BUTTON =
  "flex h-7 w-7 items-center justify-center rounded-lg border border-border/50 text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40";

interface AdminPaginationProps {
  /** Zero-based current page. */
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** Already formatted text such as "Page 2 of 9". */
  info: string;
}

/** Pagination footer shared by the admin list tables. Renders nothing for one page. */
export default function AdminPagination({
  page,
  totalPages,
  onPageChange,
  info,
}: AdminPaginationProps) {
  const { t } = useLanguage();
  if (totalPages <= 1) return null;

  const pages = generatePageNumbers(page, totalPages);
  const atStart = page <= 0;
  const atEnd = page >= totalPages - 1;

  // The footer sits under the list, so the next page would open at its last rows.
  const goTo = (next: number) => {
    onPageChange(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  return (
    <nav
      aria-label={t("admin.pagination.label")}
      className="flex items-center justify-between border-t border-border/40 bg-muted/30 px-4 py-3"
    >
      <p className="text-xs font-medium text-muted-foreground">{info}</p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label={t("admin.pagination.first")}
          onClick={() => goTo(0)}
          disabled={atStart}
          className={NAV_BUTTON}
        >
          <ChevronsLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={t("admin.pagination.previous")}
          onClick={() => goTo(page - 1)}
          disabled={atStart}
          className={NAV_BUTTON}
        >
          <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
        {pages.map((p, idx) => (
          <span key={p} className="flex items-center">
            {idx > 0 && pages[idx - 1] !== p - 1 && (
              <span className="px-1 text-xs text-muted-foreground" aria-hidden="true">
                …
              </span>
            )}
            <button
              type="button"
              aria-current={p === page ? "page" : undefined}
              onClick={() => goTo(p)}
              className={cn(
                "h-7 w-7 rounded-lg text-xs font-semibold transition",
                p === page
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "border border-border/50 text-foreground hover:bg-muted",
              )}
            >
              {p + 1}
            </button>
          </span>
        ))}
        <button
          type="button"
          aria-label={t("admin.pagination.next")}
          onClick={() => goTo(page + 1)}
          disabled={atEnd}
          className={NAV_BUTTON}
        >
          <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={t("admin.pagination.last")}
          onClick={() => goTo(totalPages - 1)}
          disabled={atEnd}
          className={NAV_BUTTON}
        >
          <ChevronsRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
