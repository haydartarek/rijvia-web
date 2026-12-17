"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "@/components/localized-link";
import Image from "next/image";
import { apiClient, isServiceUnavailable, logApiError } from "@/lib/api";
import { useLanguage } from "@/contexts/language-context";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { convertToPublicImageUrl, FALLBACK_IMAGE } from "@/lib/image-utils";
import { NATIVE_SELECT_COMPACT_CLASS } from "@/lib/native-select-styles";
import {
  SIGN_CATEGORY_LABELS,
  SIGN_DIFFICULTY_CLASSES,
  getSignCategoryLabel,
  getSignDifficultyLabel,
  normalizeSignCategory,
} from "@/lib/admin-sign-labels";
import { ServiceUnavailableBanner } from "@/components/ui/service-unavailable-banner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  Pencil,
  Search,
} from "lucide-react";

// ─── Types ─────────────────────────────────────────────

interface SignWithQuestions {
  id: number;
  signCode: string;
  category: string;
  imagePath: string | null;
  nameAr: string | null;
  nameEn: string | null;
  nameNl: string | null;
  nameFr: string | null;
  questions: SignQuestion[] | null;
}

interface SignQuestion {
  id: number;
  questionRef: string;
  difficulty: string;
  questionAr: string | null;
  questionEn: string | null;
  questionNl: string | null;
  questionFr: string | null;
}

interface QuestionRow {
  id: number;
  questionRef: string;
  difficulty: string;
  signCode: string;
  category: string;
  imagePath: string | null;
  signName: Record<string, string>;
  question: Record<string, string>;
  searchText: string;
}

// ─── Constants ─────────────────────────────────────────

const PAGE_SIZE_OPTIONS = [10, 20, 50];
const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"] as const;
const LANGUAGES = ["en", "ar", "nl", "fr"] as const;

function pick(
  values: Record<string, string>,
  language: string,
  fallback = "",
): string {
  return values[language] || values.en || fallback;
}

function toRows(detail: SignWithQuestions): QuestionRow[] {
  const signName: Record<string, string> = {
    en: detail.nameEn ?? "",
    ar: detail.nameAr ?? "",
    nl: detail.nameNl ?? "",
    fr: detail.nameFr ?? "",
  };

  return (detail.questions ?? []).map((question) => {
    const text: Record<string, string> = {
      en: question.questionEn ?? "",
      ar: question.questionAr ?? "",
      nl: question.questionNl ?? "",
      fr: question.questionFr ?? "",
    };

    return {
      id: question.id,
      questionRef: question.questionRef,
      difficulty: question.difficulty,
      signCode: detail.signCode,
      category: normalizeSignCategory(detail.category),
      imagePath: detail.imagePath,
      signName,
      question: text,
      searchText: [
        detail.signCode,
        question.questionRef,
        ...LANGUAGES.map((language) => signName[language]),
        ...LANGUAGES.map((language) => text[language]),
      ]
        .join(" ")
        .toLowerCase(),
    };
  });
}

function compareRows(a: QuestionRow, b: QuestionRow): number {
  const bySign = a.signCode.localeCompare(b.signCode, undefined, {
    numeric: true,
    sensitivity: "base",
  });

  return bySign !== 0
    ? bySign
    : a.questionRef.localeCompare(b.questionRef, undefined, { numeric: true });
}

// ─── Page ──────────────────────────────────────────────

export default function AdminSignQuestionsPage() {
  const { t, language, isRTL } = useLanguage();

  const [rows, setRows] = useState<QuestionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [serviceUnavailable, setServiceUnavailable] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  const runId = useRef(0);

  const loadQuestions = useCallback(async () => {
    const currentRun = ++runId.current;

    setLoading(true);
    setFailed(false);
    setServiceUnavailable(false);
    setRows([]);

    try {
      // One request returns every sign with its questions.
      const { data: signs } = await apiClient.get<SignWithQuestions[]>(
        "/admin/sign-quiz/signs/questions",
      );

      if (currentRun !== runId.current) return;

      setRows(signs.flatMap(toRows).sort(compareRows));
    } catch (err) {
      if (currentRun !== runId.current) return;

      logApiError("Failed to load admin sign questions", err);

      if (isServiceUnavailable(err)) {
        setServiceUnavailable(true);
      } else {
        setFailed(true);
      }
    } finally {
      if (currentRun === runId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQuestions();

    return () => {
      runId.current += 1;
    };
  }, [loadQuestions]);

  const categories = useMemo(
    () =>
      Object.keys(SIGN_CATEGORY_LABELS).filter((code) =>
        rows.some((row) => row.category === code),
      ),
    [rows],
  );

  const filtered = useMemo(() => {
    const needle = searchInput.trim().toLowerCase();

    return rows.filter(
      (row) =>
        (!categoryFilter || row.category === categoryFilter) &&
        (!difficultyFilter || row.difficulty === difficultyFilter) &&
        (!needle || row.searchText.includes(needle)),
    );
  }, [rows, searchInput, categoryFilter, difficultyFilter]);

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / size));
  const currentPage = Math.min(page, totalPages - 1);
  const pageRows = filtered.slice(
    currentPage * size,
    currentPage * size + size,
  );
  const startIdx = totalItems > 0 ? currentPage * size + 1 : 0;
  const endIdx = Math.min(currentPage * size + pageRows.length, totalItems);

  const PrevIcon = isRTL ? ChevronRight : ChevronLeft;
  const NextIcon = isRTL ? ChevronLeft : ChevronRight;
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  if (failed && rows.length === 0) {
    return (
      <div className="space-y-5">
        <AdminPageHeader
          icon={<ListChecks className="h-6 w-6" />}
          title={t("admin.signs.questions_page_title")}
          description={t("admin.signs.questions_page_description")}
        />
        <div
          role="alert"
          className="space-y-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center"
        >
          <AlertTriangle className="mx-auto h-10 w-10 text-destructive" aria-hidden="true" />
          <p className="font-semibold text-destructive">
            {t("admin.signs.questions_load_error")}
          </p>
          <Button variant="outline" onClick={() => void loadQuestions()}>
            {t("admin.signs.retry")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {serviceUnavailable && (
        <ServiceUnavailableBanner onRetry={() => void loadQuestions()} />
      )}

      <AdminPageHeader
        icon={<ListChecks className="h-6 w-6" />}
        title={t("admin.signs.questions_page_title")}
        description={t("admin.signs.questions_page_description")}
        metrics={[
          {
            label: t("admin.signs.questions_total"),
            value: rows.length.toLocaleString(),
            tone: "primary",
          },
        ]}
        actions={
          <Button asChild variant="outline" className="gap-2">
            <Link href="/admin/signs">
              <BackIcon className="h-4 w-4" />
              {t("admin.signs.questions_back")}
            </Link>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] max-w-sm flex-1">
          <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id="admin-sign-questions-search"
            name="signQuestionsSearch"
            type="text"
            autoComplete="off"
            aria-label={t("admin.signs.questions_search_placeholder")}
            placeholder={t("admin.signs.questions_search_placeholder")}
            value={searchInput}
            onChange={(event) => {
              setSearchInput(event.target.value);
              setPage(0);
            }}
            className="w-full rounded-xl border border-border/50 bg-background py-2 pe-3 ps-9 text-sm transition focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        <select
          id="admin-sign-questions-category-filter"
          name="categoryFilter"
          aria-label={t("admin.signs.col_category")}
          value={categoryFilter}
          onChange={(event) => {
            setCategoryFilter(event.target.value);
            setPage(0);
          }}
          className={NATIVE_SELECT_COMPACT_CLASS}
        >
          <option value="">{t("admin.signs.all_categories")}</option>
          {categories.map((code) => (
            <option key={code} value={code}>
              {getSignCategoryLabel(code, language)}
            </option>
          ))}
        </select>

        <select
          id="admin-sign-questions-difficulty-filter"
          name="difficultyFilter"
          aria-label={t("admin.signs.questions_col_difficulty")}
          value={difficultyFilter}
          onChange={(event) => {
            setDifficultyFilter(event.target.value);
            setPage(0);
          }}
          className={NATIVE_SELECT_COMPACT_CLASS}
        >
          <option value="">{t("admin.signs.questions_all_difficulties")}</option>
          {DIFFICULTIES.map((level) => (
            <option key={level} value={level}>
              {getSignDifficultyLabel(level, language)}
            </option>
          ))}
        </select>

        <select
          id="admin-sign-questions-page-size"
          name="pageSize"
          aria-label={t("admin.signs.per_page")}
          value={size}
          onChange={(event) => {
            setSize(Number(event.target.value));
            setPage(0);
          }}
          className={NATIVE_SELECT_COMPACT_CLASS}
        >
          {PAGE_SIZE_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option} {t("admin.signs.per_page")}
            </option>
          ))}
        </select>

        {loading && (
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        )}
      </div>

      {totalItems > 0 && (
        <p className="text-sm text-muted-foreground">
          {t("admin.signs.showing")}{" "}
          <span className="font-semibold text-foreground">
            {startIdx}–{endIdx}
          </span>{" "}
          {t("admin.signs.of")}{" "}
          <span className="font-semibold text-foreground">{totalItems}</span>
        </p>
      )}

      <div className="overflow-hidden rounded-2xl border border-border/50 bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border/40 bg-muted/50">
              <tr className="text-xs  text-muted-foreground">
                <th className="w-14 px-4 py-3 text-start font-semibold">
                  {t("admin.signs.questions_col_no")}
                </th>
                <th className="px-4 py-3 text-start font-semibold">
                  {t("admin.signs.questions_col_sign")}
                </th>
                <th className="px-4 py-3 text-start font-semibold">
                  {t("admin.signs.questions_col_question")}
                </th>
                <th className="px-4 py-3 text-start font-semibold">
                  {t("admin.signs.col_category")}
                </th>
                <th className="px-4 py-3 text-start font-semibold">
                  {t("admin.signs.questions_col_difficulty")}
                </th>
                <th className="px-4 py-3 text-end font-semibold">
                  {t("admin.signs.col_actions")}
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border/30">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-16 text-center">
                    <p className="text-muted-foreground">
                      {loading
                        ? t("admin.signs.questions_loading")
                        : t("admin.signs.questions_no_results")}
                    </p>
                  </td>
                </tr>
              ) : (
                pageRows.map((row, index) => (
                  <tr
                    key={`${row.signCode}-${row.questionRef}-${row.id}`}
                    className="transition-colors hover:bg-muted/30"
                  >
                    <td className="px-4 py-3">
                      <span className="text-xs font-semibold text-foreground">
                        {currentPage * size + index + 1}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-xl bg-muted">
                          <Image
                            src={
                              convertToPublicImageUrl(row.imagePath ?? undefined) ||
                              FALLBACK_IMAGE
                            }
                            alt={row.signCode}
                            fill
                            unoptimized
                            className="object-contain p-1"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-foreground" dir="ltr">
                            {row.signCode}
                          </p>
                          <p className="line-clamp-1 text-xs text-muted-foreground">
                            {pick(row.signName, language)}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="max-w-sm px-4 py-3">
                      <span className="line-clamp-2 text-sm text-foreground">
                        {pick(row.question, language) ||
                          t("admin.quizzes.untitled")}
                      </span>
                      <span
                        className="mt-0.5 block text-xs text-muted-foreground"
                        dir="ltr"
                      >
                        {row.questionRef}
                      </span>
                    </td>

                    <td className="px-4 py-3">
                      <Badge variant="outline" className="text-xs font-medium">
                        {getSignCategoryLabel(row.category, language)}
                      </Badge>
                    </td>

                    <td className="px-4 py-3">
                      <Badge
                        className={cn(
                          "border-0 text-xs font-semibold",
                          SIGN_DIFFICULTY_CLASSES[row.difficulty] ||
                            "bg-muted text-foreground",
                        )}
                      >
                        {getSignDifficultyLabel(row.difficulty, language)}
                      </Badge>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end">
                        <Button
                          asChild
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground hover:bg-primary/10 hover:text-primary"
                        >
                          <Link
                            href={`/admin/signs/${encodeURIComponent(row.signCode)}/questions/${encodeURIComponent(row.questionRef)}/edit?returnTo=${encodeURIComponent("/admin/signs/questions")}`}
                            aria-label={t("admin.signs.edit_question")}
                            title={t("admin.signs.edit_question")}
                          >
                            <Pencil className="h-4 w-4" />
                          </Link>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="icon-sm"
            disabled={currentPage === 0}
            onClick={() => {
              setPage(currentPage - 1);
              window.scrollTo({ top: 0, behavior: "instant" });
            }}
            aria-label={t("admin.signs.questions_prev")}
          >
            <PrevIcon className="h-4 w-4" />
          </Button>
          <span className="text-sm font-semibold text-muted-foreground">
            {t("admin.signs.page_info")
              .replace("{current}", String(currentPage + 1))
              .replace("{total}", String(totalPages))}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            disabled={currentPage >= totalPages - 1}
            onClick={() => {
              setPage(currentPage + 1);
              window.scrollTo({ top: 0, behavior: "instant" });
            }}
            aria-label={t("admin.signs.questions_next")}
          >
            <NextIcon className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
