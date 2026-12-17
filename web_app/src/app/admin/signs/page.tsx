"use client";

import { useLocalizedRouter } from "@/hooks/use-localized-router";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "@/components/localized-link";
import Image from "next/image";
import { useSearchParams, usePathname } from "next/navigation";
import { apiClient, isServiceUnavailable, logApiError } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/constants";
import { useLanguage } from "@/contexts/language-context";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminPagination from "@/components/admin/AdminPagination";
import AdminSortableHeader from "@/components/admin/AdminSortableHeader";
import { parseOptionParam, parsePageParam } from "@/lib/admin-list-params";
import { convertToPublicImageUrl, FALLBACK_IMAGE } from "@/lib/image-utils";
import { NATIVE_SELECT_COMPACT_CLASS } from "@/lib/native-select-styles";
import { SIGN_CATEGORY_LABELS as CATEGORY_LABELS } from "@/lib/admin-sign-labels";
import { ServiceUnavailableBanner } from "@/components/ui/service-unavailable-banner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Search,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  TrafficCone,
  ListChecks,
  Pencil,
} from "lucide-react";

// ─── Types ─────────────────────────────────────────────

interface TrafficSign {
  id: number;
  signCode: string;
  categoryCode: string;
  nameAr: string;
  nameEn: string;
  nameNl: string;
  nameFr: string;
  descriptionAr: string;
  descriptionEn: string;
  descriptionNl: string;
  descriptionFr: string;
  imageUrl: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
interface PageResponse {
  items: TrafficSign[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}
interface CategoryOption {
  code: string;
  nameEn: string;
  nameAr: string;
  nameNl: string;
  nameFr: string;
}
interface SignQuestionSummary {
  id: number;
  questionRef: string;
  difficulty: string;
  questionEn: string;
  questionAr: string;
  questionNl: string;
  questionFr: string;
}

// ─── Constants ─────────────────────────────────────────

const PAGE_SIZE_OPTIONS = [10, 20, 50];

const CATEGORY_BADGE_CLASSES: Record<string, string> = {
  A: "bg-red-500/10 text-red-600 border-red-200",
  B: "bg-amber-500/10 text-amber-600 border-amber-200",
  C: "bg-orange-500/10 text-orange-600 border-orange-200",
  D: "bg-blue-500/10 text-blue-600 border-blue-200",
  E: "bg-slate-500/10 text-slate-600 border-slate-200",
  F: "bg-green-500/10 text-green-600 border-green-200",
  G: "bg-orange-500/10 text-orange-600 border-orange-200",
  M: "bg-teal-500/10 text-teal-600 border-teal-200",
  T: "bg-slate-500/10 text-slate-600 border-slate-200",
  Z: "bg-indigo-500/10 text-indigo-600 border-indigo-200",
};

type SortField =
  | "signCode"
  | "nameEn"
  | "nameAr"
  | "nameNl"
  | "nameFr"
  | "categoryCode";
type SortDir = "asc" | "desc";

const SORT_FIELDS: readonly SortField[] = [
  "signCode",
  "nameEn",
  "nameAr",
  "nameNl",
  "nameFr",
  "categoryCode",
];

const NAME_SORT_FIELD: Record<string, SortField> = {
  en: "nameEn",
  ar: "nameAr",
  nl: "nameNl",
  fr: "nameFr",
};

// ─── Helpers ────────────────────────────────────────────

function DetailLang({
  label,
  name,
  desc,
  dir,
}: {
  label: string;
  name: string;
  desc: string;
  dir?: string;
}) {
  return (
    <div
      className="rounded-xl border border-border/50 bg-muted/30 p-3"
      dir={dir}
    >
      <p className="text-xs font-semibold text-muted-foreground  mb-1">
        {label}
      </p>
      <p className="text-sm font-semibold text-foreground">{name || "—"}</p>
      {desc && (
        <p className="text-xs text-muted-foreground mt-1 line-clamp-3">
          {desc}
        </p>
      )}
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────

export default function AdminSignsPage() {
  const { t, language } = useLanguage();
  const router = useLocalizedRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [signs, setSigns] = useState<TrafficSign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<CategoryOption[]>([]);

  // The URL is user-editable; never forward an unvalidated value to the API.
  const [page, setPage] = useState(parsePageParam(searchParams.get("page")));
  const [size, setSize] = useState(
    parseOptionParam(searchParams.get("size"), PAGE_SIZE_OPTIONS, 20),
  );
  const [sortField, setSortField] = useState<SortField>(
    parseOptionParam(searchParams.get("sortField"), SORT_FIELDS, "signCode"),
  );
  const [sortDir, setSortDir] = useState<SortDir>(
    parseOptionParam(searchParams.get("sortDir"), ["asc", "desc"] as const, "asc"),
  );
  const [categoryFilter, setCategoryFilter] = useState(
    searchParams.get("categoryCode") || "",
  );
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [questionsBySign, setQuestionsBySign] = useState<Record<number, SignQuestionSummary[]>>({});
  const [questionsLoadingId, setQuestionsLoadingId] = useState<number | null>(null);
  const [questionsErrorId, setQuestionsErrorId] = useState<number | null>(null);
  const [serviceUnavailable, setServiceUnavailable] = useState(false);

  useEffect(() => {
    apiClient
      .get<CategoryOption[]>("/categories")
      .then((res) => setCategories(res.data))
      .catch(() => {});
  }, []);

  const updateUrl = useCallback(
    (params: Record<string, string | number>) => {
      const sp = new URLSearchParams();
      const merged = {
        page,
        size,
        sortField,
        sortDir,
        categoryCode: categoryFilter,
        q: searchQuery,
        ...params,
      };
      Object.entries(merged).forEach(([k, v]) => {
        const val = String(v);
        if (k === "page") sp.set(k, val);
        else if (
          val !== "" &&
          val !== "0" &&
          val !== "undefined" &&
          val !== "null"
        )
          sp.set(k, val);
      });
      if (!sp.has("page")) sp.set("page", "0");
      router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
    },
    [
      page,
      size,
      sortField,
      sortDir,
      categoryFilter,
      searchQuery,
      pathname,
      router,
    ],
  );

  const fetchIdRef = useRef(0);
  const questionsRequestRef = useRef(0);

  const fetchSigns = useCallback(async () => {
    // Only the latest request may update the page; older responses are ignored.
    const requestId = ++fetchIdRef.current;
    try {
      setLoading(true);
      setError(null);
      const params: Record<string, string | number> = {
        page,
        size,
        sort: `${sortField},${sortDir}`,
      };
      if (categoryFilter) params.categoryCode = categoryFilter;
      if (searchQuery) params.q = searchQuery;
      const res = await apiClient.get<PageResponse>(
        API_ENDPOINTS.ADMIN.SIGNS.LIST,
        params,
      );
      if (requestId !== fetchIdRef.current) return;
      setSigns(res.data.items);
      setTotalItems(res.data.totalItems);
      setTotalPages(res.data.totalPages);
      setServiceUnavailable(false);
    } catch (err) {
      if (requestId !== fetchIdRef.current) return;
      logApiError("Failed to fetch admin signs", err);
      if (isServiceUnavailable(err)) setServiceUnavailable(true);
      else setError(t("admin.signs.fetch_error"));
    } finally {
      if (requestId === fetchIdRef.current) setLoading(false);
    }
  }, [page, size, sortField, sortDir, categoryFilter, searchQuery, t]);

  const loadSignQuestions = async (sign: TrafficSign) => {
    const requestId = ++questionsRequestRef.current;
    setQuestionsLoadingId(sign.id);
    setQuestionsErrorId(null);
    try {
      const response = await apiClient.get<{ questions: SignQuestionSummary[] }>(
        `/admin/sign-quiz/signs/${encodeURIComponent(sign.signCode)}`,
      );
      setQuestionsBySign((current) => ({ ...current, [sign.id]: response.data.questions }));
    } catch (err) {
      logApiError("Failed to fetch sign questions", err);
      if (requestId === questionsRequestRef.current) setQuestionsErrorId(sign.id);
    } finally {
      if (requestId === questionsRequestRef.current) setQuestionsLoadingId(null);
    }
  };

  useEffect(() => {
    fetchSigns();
  }, [fetchSigns]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== searchQuery) {
        setSearchQuery(searchInput);
        setPage(0);
        updateUrl({ q: searchInput, page: 0 });
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]); // eslint-disable-line

  const handlePageChange = (p: number) => {
    setPage(p);
    updateUrl({ page: p });
  };
  const handleSizeChange = (s: number) => {
    setSize(s);
    setPage(0);
    updateUrl({ size: s, page: 0 });
  };
  const handleCategoryChange = (c: string) => {
    setCategoryFilter(c);
    setPage(0);
    updateUrl({ categoryCode: c, page: 0 });
  };

  const isNameSortField = (f: SortField) =>
    ["nameEn", "nameAr", "nameNl", "nameFr"].includes(f);

  const handleSort = (field: SortField) => {
    const isSame =
      sortField === field ||
      (isNameSortField(field) && isNameSortField(sortField));
    const newDir: SortDir = isSame && sortDir === "asc" ? "desc" : "asc";
    setSortField(field);
    setSortDir(newDir);
    setPage(0);
    updateUrl({ sortField: field, sortDir: newDir, page: 0 });
  };

  const getSignName = (sign: TrafficSign) =>
    ({ en: sign.nameEn, ar: sign.nameAr, nl: sign.nameNl, fr: sign.nameFr })[
      language
    ] ||
    sign.nameEn ||
    sign.signCode;
  const getCategoryLabel = (code: string) => {
    const cat = categories.find((c) => c.code === code);
    if (cat)
      return (
        { en: cat.nameEn, ar: cat.nameAr, nl: cat.nameNl, fr: cat.nameFr }[
          language
        ] || cat.nameEn
      );
    return (
      CATEGORY_LABELS[code]?.[language] || CATEGORY_LABELS[code]?.en || code
    );
  };

  const startIdx = totalItems > 0 ? page * size + 1 : 0;
  const endIdx = Math.min((page + 1) * size, totalItems);

  // ── Loading skeleton ──
  if (loading && signs.length === 0) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-8 bg-muted rounded-xl w-64" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="bg-card rounded-2xl border border-border/50 h-16"
            />
          ))}
        </div>
      </div>
    );
  }

  // ── Full error state ──
  if (error && signs.length === 0) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-destructive mx-auto" />
        <p className="text-destructive font-semibold">{error}</p>
        <Button variant="outline" onClick={fetchSigns}>
          {t("admin.signs.retry")}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {serviceUnavailable && <ServiceUnavailableBanner onRetry={fetchSigns} />}

      {error && signs.length > 0 && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          <span>{error}</span>
          <Button type="button" variant="outline" size="sm" onClick={fetchSigns}>
            {t("admin.signs.retry")}
          </Button>
        </div>
      )}

      <AdminPageHeader
        icon={<TrafficCone className="h-6 w-6" />}
        title={t("admin.signs.title")}
        description={t("admin.signs.description")}
        metrics={[
          {
            label: t("admin.signs.total_count"),
            value: totalItems.toLocaleString(),
            tone: "primary",
          },
        ]}
        actions={
          <Button asChild className="gap-2 shadow-md">
            <Link href="/admin/signs/questions">
              <ListChecks className="h-4 w-4" />
              {t("admin.signs.questions_view_all")}
            </Link>
          </Button>
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
          <input
            id="admin-signs-search"
            name="signsSearch"
            type="text"
            autoComplete="off"
            aria-label={t("admin.signs.search_placeholder")}
            placeholder={t("admin.signs.search_placeholder")}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full ps-9 pe-3 py-2 rounded-xl border border-border/50 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition"
          />
        </div>
        <select
          id="admin-signs-category-filter"
          name="categoryFilter"
          aria-label={t("admin.signs.col_category")}
          value={categoryFilter}
          onChange={(e) => handleCategoryChange(e.target.value)}
          className={NATIVE_SELECT_COMPACT_CLASS}
        >
          <option value="">{t("admin.signs.all_categories")}</option>
          {categories.map((cat) => (
            <option key={cat.code} value={cat.code}>
              {getCategoryLabel(cat.code)} ({cat.code})
            </option>
          ))}
        </select>
        <select
          id="admin-signs-page-size"
          name="pageSize"
          aria-label={t("admin.signs.per_page")}
          value={size}
          onChange={(e) => handleSizeChange(Number(e.target.value))}
          className={NATIVE_SELECT_COMPACT_CLASS}
        >
          {PAGE_SIZE_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s} {t("admin.signs.per_page")}
            </option>
          ))}
        </select>
        {loading && (
          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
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

      {/* Table */}
      <div className="bg-card rounded-2xl border border-border/50 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 border-b border-border/40">
              <tr className="text-xs  text-muted-foreground">
                <th className="px-4 py-3 text-start font-semibold w-16">
                  {t("admin.signs.col_image")}
                </th>
                <AdminSortableHeader
                  label={t("admin.signs.col_code")}
                  active={sortField === "signCode"}
                  direction={sortDir}
                  onSort={() => handleSort("signCode")}
                />
                <AdminSortableHeader
                  label={t("admin.signs.col_name")}
                  active={isNameSortField(sortField)}
                  direction={sortDir}
                  onSort={() => handleSort(NAME_SORT_FIELD[language] || "nameEn")}
                />
                <AdminSortableHeader
                  label={t("admin.signs.col_category")}
                  active={sortField === "categoryCode"}
                  direction={sortDir}
                  onSort={() => handleSort("categoryCode")}
                />
                <th className="px-4 py-3 text-end font-semibold">
                  {t("admin.signs.col_actions")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {signs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-16 text-center">
                    <div className="space-y-2">
                      <TrafficCone className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden="true" />
                      <p className="text-muted-foreground">
                        {t("admin.signs.no_results")}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                signs.map((sign) => (
                  <React.Fragment key={sign.id}>
                    <tr className="hover:bg-muted/30 transition-colors">
                      {/* Image */}
                      <td className="px-4 py-3">
                        <div className="w-11 h-11 relative rounded-xl overflow-hidden bg-muted flex-shrink-0">
                          <Image
                            src={
                              convertToPublicImageUrl(sign.imageUrl) ||
                              FALLBACK_IMAGE
                            }
                            alt={sign.signCode}
                            fill
                            unoptimized
                            className="object-contain p-1"
                            sizes="44px"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                FALLBACK_IMAGE;
                            }}
                          />
                        </div>
                      </td>
                      {/* Code */}
                      <td className="px-4 py-3">
                        <span className="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-lg text-xs">
                          {sign.signCode}
                        </span>
                      </td>
                      {/* Name */}
                      <td className="px-4 py-3">
                        <span className="text-foreground text-sm">
                          {getSignName(sign)}
                        </span>
                      </td>
                      {/* Category */}
                      <td className="px-4 py-3">
                        <Badge
                          className={cn(
                            "text-xs font-semibold border",
                            CATEGORY_BADGE_CLASSES[
                              sign.categoryCode?.charAt(0)?.toUpperCase()
                            ] || "bg-muted text-muted-foreground border-border",
                          )}
                        >
                          {getCategoryLabel(sign.categoryCode)}
                        </Badge>
                      </td>
                      {/* Actions */}
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              const opening = expandedId !== sign.id;
                              setExpandedId(opening ? sign.id : null);
                              if (opening) void loadSignQuestions(sign);
                            }}
                            aria-expanded={expandedId === sign.id}
                            aria-label={t("admin.signs.view")}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition"
                          >
                            {expandedId === sign.id ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Expanded Row */}
                    {expandedId === sign.id && (
                      <tr className="bg-primary/5">
                        <td colSpan={5} className="px-6 py-4 space-y-3">
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                            <DetailLang
                              label={t("admin.settings_page.language_en")}
                              name={sign.nameEn}
                              desc={sign.descriptionEn}
                            />
                            <DetailLang
                              label={t("admin.settings_page.language_ar")}
                              name={sign.nameAr}
                              desc={sign.descriptionAr}
                              dir="rtl"
                            />
                            <DetailLang
                              label={t("admin.settings_page.language_nl")}
                              name={sign.nameNl}
                              desc={sign.descriptionNl}
                            />
                            <DetailLang
                              label={t("admin.settings_page.language_fr")}
                              name={sign.nameFr}
                              desc={sign.descriptionFr}
                            />
                          </div>
                          <div className="space-y-3 border-t border-border/40 pt-3">
                            <h3 className="text-sm font-bold text-foreground">
                              {t("admin.signs.questions")}
                            </h3>
                            {questionsLoadingId === sign.id ? (
                              <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
                            ) : questionsErrorId === sign.id ? (
                              <Button type="button" variant="outline" size="sm" onClick={() => void loadSignQuestions(sign)}>
                                {t("admin.signs.retry")}
                              </Button>
                            ) : questionsBySign[sign.id]?.length ? (
                              <div className="overflow-x-auto rounded-xl border border-border/50 bg-card">
                                <table className="w-full text-sm">
                                  <thead className="border-b border-border/40 bg-muted/50">
                                    <tr className="text-xs  text-muted-foreground">
                                      <th scope="col" className="px-4 py-3 text-start font-semibold">{t("admin.quizzes.col_question")}</th>
                                      <th scope="col" className="px-4 py-3 text-start font-semibold">{t("admin.quizzes.col_difficulty")}</th>
                                      <th scope="col" className="px-4 py-3 text-end font-semibold">{t("admin.quizzes.col_actions")}</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-border/30">
                                    {questionsBySign[sign.id].map((question) => {
                                      const suffix = language.charAt(0).toUpperCase() + language.slice(1);
                                      const localizedQuestion = question[`question${suffix}` as keyof SignQuestionSummary] || question.questionEn;
                                      const query = searchParams.toString();
                                      const returnTo = `/admin/signs${query ? `?${query}` : ""}`;
                                      return (
                                        <tr key={question.id} className="transition-colors hover:bg-muted/30">
                                          <td className="max-w-sm px-4 py-3">
                                            <span className="line-clamp-2 text-sm text-foreground">{localizedQuestion}</span>
                                            <span className="text-xs text-muted-foreground" dir="ltr">{question.questionRef}</span>
                                          </td>
                                          <td className="px-4 py-3">
                                            <Badge variant="outline" className="text-xs font-medium">
                                              {t(`difficulty.${question.difficulty.toLowerCase()}`)}
                                            </Badge>
                                          </td>
                                          <td className="px-4 py-3">
                                            <div className="flex items-center justify-end">
                                              <Link
                                                href={`/admin/signs/${encodeURIComponent(sign.signCode)}/questions/${encodeURIComponent(question.questionRef)}/edit?returnTo=${encodeURIComponent(returnTo)}`}
                                                aria-label={t("admin.signs.edit_question")}
                                                title={t("admin.signs.edit_question")}
                                                className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-primary/10 hover:text-primary"
                                              >
                                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                              </Link>
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            ) : (
                              <p className="text-sm text-muted-foreground">{t("admin.signs.no_questions")}</p>
                            )}
                          </div>
                          {sign.imageUrl && (
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground font-semibold">
                                {t("admin.signs.meta_url")}:
                              </span>
                              <code className="text-xs bg-muted px-2 py-0.5 rounded-lg text-muted-foreground break-all">
                                {sign.imageUrl}
                              </code>
                            </div>
                          )}
                          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-1 border-t border-border/40">
                            <span>
                              {t("admin.signs.meta_status")}:{" "}
                              <strong>
                                {sign.isActive
                                  ? t("admin.signs.active")
                                  : t("admin.signs.inactive")}
                              </strong>
                            </span>
                            {sign.createdAt && (
                              <span>
                                {t("admin.signs.meta_created")}:{" "}
                                {new Date(sign.createdAt).toLocaleDateString(language)}
                              </span>
                            )}
                            {sign.updatedAt && (
                              <span>
                                {t("admin.signs.meta_updated")}:{" "}
                                {new Date(sign.updatedAt).toLocaleDateString(language)}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>

        <AdminPagination
          page={page}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          info={t("admin.signs.page_info")
            .replace("{current}", String(page + 1))
            .replace("{total}", String(totalPages))}
        />
      </div>
    </div>
  );
}
