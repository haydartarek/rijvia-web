"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "@/components/localized-link";
import ArticleLearningCards from "@/components/blog/ArticleLearningCards";
import { InlineLinkText } from "@/components/seo/inline-link-text";
import { planLessonLinks, splitLessonContent } from "@/components/seo/contextual-links";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import {
  PageHeroDescription,
  PageHeroSurface,
  PageHeroTitle,
  PageMetricCard,
  PageSectionSurface,
} from "@/components/ui/page-surface";
import {
  getLessonByCode,
  getAllLessons,
  getLessonProgress,
  markLessonPageRead,
  type LessonProgress,
} from "@/services/lessonService";
import { isServiceUnavailable, logApiError } from "@/lib/api";
import { ServiceUnavailableBanner } from "@/components/ui/service-unavailable-banner";
import { LoadErrorState } from "@/components/ui/load-error-state";
import { PageLoading } from "@/components/ui/page-loading";
import { useLanguage } from "@/contexts/language-context";
import { useAuth } from "@/contexts/auth-context";
import { cn } from "@/lib/utils";
import { resolveLessonImageUrl } from "@/lib/lesson-image-url";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  FileText,
} from "lucide-react";
import type { Lesson, LessonDetail, LessonPage } from "@/lib/types";

type MultiLang = {
  titleEn: string;
  titleAr: string;
  titleNl: string;
  titleFr: string;
};

type MultiLangDescription = {
  descriptionEn: string;
  descriptionAr: string;
  descriptionNl: string;
  descriptionFr: string;
};

function getLangTitle(obj: MultiLang, lang: string): string {
  return (
    (
      { ar: obj.titleAr, nl: obj.titleNl, fr: obj.titleFr } as Record<
        string,
        string
      >
    )[lang] ?? obj.titleEn
  );
}

function getLangDescription(obj: MultiLangDescription, lang: string): string {
  return (
    (
      {
        ar: obj.descriptionAr,
        nl: obj.descriptionNl,
        fr: obj.descriptionFr,
      } as Record<string, string>
    )[lang] ?? obj.descriptionEn
  );
}

function getPageContent(page: LessonPage, lang: string) {
  const map: Record<
    string,
    { title: string; content: string }
  > = {
    en: {
      title: page.titleEn,
      content: page.contentEn,
    },
    ar: {
      title: page.titleAr,
      content: page.contentAr,
    },
    nl: {
      title: page.titleNl,
      content: page.contentNl,
    },
    fr: {
      title: page.titleFr,
      content: page.contentFr,
    },
  };
  return map[lang] ?? map.en;
}

export default function LessonDetailClient({
  initialLesson,
  initialLessons,
  availableSignCodes = [],
}: Readonly<{
  initialLesson: LessonDetail | null;
  initialLessons: Lesson[];
  availableSignCodes?: readonly string[];
}>) {
  const params = useParams();
  const lessonIdOrCode = params.lessonId as string;
  const { t, language } = useLanguage();
  const { user } = useAuth();

  const [lesson, setLesson] = useState<LessonDetail | null>(initialLesson);
  const [allLessons, setAllLessons] = useState<Lesson[]>(initialLessons);
  const [loading, setLoading] = useState(initialLesson === null);
  const [error, setError] = useState<string | null>(null);
  const [activePage, setActivePage] = useState(0);
  const contentRef = useRef<HTMLDivElement>(null);
  const [lessonProgress, setLessonProgress] = useState<LessonProgress | null>(
    null,
  );
  const [serviceUnavailable, setServiceUnavailable] = useState(false);
  const [fetchKey, setFetchKey] = useState(0);
  const trackedPagesRef = useRef<Set<number>>(new Set());

  const currentUserId = user?.userId ?? null;

  useEffect(() => {
    let cancelled = false;

    const buildTrackedPages = (pagesRead: number) =>
      new Set(
        Array.from({ length: Math.max(pagesRead, 0) }, (_, index) => index + 1),
      );

    const loadLesson = async () => {
      const useInitialData =
        fetchKey === 0 && initialLesson?.lessonCode === lessonIdOrCode;

      if (!useInitialData) {
        setLoading(true);
      }
      setError(null);

      try {
        const [detail, list] = useInitialData
          ? [initialLesson, initialLessons]
          : await Promise.all([
              getLessonByCode(lessonIdOrCode),
              getAllLessons(),
            ]);
        const lessonPages = detail.pages?.length ?? 0;
        let progress: LessonProgress | null = null;

        if (currentUserId) {
          try {
            progress = await getLessonProgress(lessonIdOrCode);
          } catch (progressError) {
            logApiError("Failed to load lesson progress", progressError);
          }
        }

        if (!cancelled) {
          setLesson(detail);
          setAllLessons(list);
          setLessonProgress(progress);
          if (progress) {
            const safePagesRead = Math.min(
              progress.pagesRead ?? 0,
              lessonPages,
            );
            trackedPagesRef.current = buildTrackedPages(safePagesRead);
          } else {
            trackedPagesRef.current = new Set();
          }
          setServiceUnavailable(false);
        }
      } catch (err) {
        logApiError("Failed to load lesson", err);
        if (!cancelled) {
          if (isServiceUnavailable(err)) {
            setServiceUnavailable(true);
          } else {
            setError((err as Error)?.message ?? t("common.load_error"));
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadLesson();

    return () => {
      cancelled = true;
    };
  }, [
    lessonIdOrCode,
    fetchKey,
    t,
    currentUserId,
    initialLesson,
    initialLessons,
  ]);

  useEffect(() => {
    if (loading || !lesson || !contentRef.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      const section = visible[0]?.target as HTMLElement | undefined;
      if (section) setActivePage(Number(section.dataset.lessonPage) - 1);
    }, { rootMargin: "-80px 0px -50% 0px", threshold: 0 });
    contentRef.current.querySelectorAll("[data-lesson-page]").forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [lesson, loading]);

  useEffect(() => {
    if (loading || !user || !lesson || lesson.pages.length === 0) {
      return;
    }

    const pageNumber = activePage + 1;
    if (trackedPagesRef.current.has(pageNumber)) {
      return;
    }

    let cancelled = false;

    const persistProgress = async () => {
      try {
        const progress = await markLessonPageRead(
          lesson.lessonCode,
          lesson.pages.length,
          pageNumber,
        );

        if (!cancelled) {
          const trackedPages = new Set<number>();
          for (
            let index = 1;
            index <= (progress.pagesRead ?? pageNumber);
            index += 1
          ) {
            trackedPages.add(index);
          }
          trackedPagesRef.current = trackedPages;
          setLessonProgress(progress);
        }
      } catch (progressError) {
        logApiError("Failed to persist lesson progress", progressError);
      }
    };

    void persistProgress();

    return () => {
      cancelled = true;
    };
  }, [user, lesson, activePage, loading]);

  // Which existing words of this lesson become links; recomputed only when the text changes.
  const { sortedPages, lessonText, lessonLinks } = useMemo(() => {
    const sortedPages = [...(lesson?.pages ?? [])].sort((a, b) => a.pageNumber - b.pageNumber);
    const lessonText = sortedPages.map((page) => ({
      pageNumber: page.pageNumber,
      paragraphs: splitLessonContent(getPageContent(page, language).content),
    }));
    const lessonLinks = planLessonLinks({
      lessonCode: lesson?.lessonCode ?? "",
      language,
      pages: lessonText,
      signCodes: availableSignCodes,
      lessonCodes: allLessons.length ? allLessons.map((item) => item.lessonCode) : undefined,
    });
    return { sortedPages, lessonText, lessonLinks };
  }, [lesson, language, availableSignCodes, allLessons]);

  if (serviceUnavailable) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <ServiceUnavailableBanner
          onRetry={() => {
            setServiceUnavailable(false);
            setFetchKey((k) => k + 1);
          }}
        />
      </div>
    );
  }

  if (loading) {
    return <PageLoading />;
  }

  if (error) {
    return (
      <LoadErrorState
        message={error}
        onRetry={() => {
          setError(null);
          setFetchKey((current) => current + 1);
        }}
        secondaryAction={
          <Button variant="outline" asChild>
            <Link href="/lessons">{t("lessons.back_to_all")}</Link>
          </Button>
        }
      />
    );
  }

  if (!lesson) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-lg text-muted-foreground">
          {error ?? t("lessons.not_found")}
        </p>
        <Button variant="outline" asChild>
          <Link href="/lessons">
            <ArrowLeft className="me-2 h-4 w-4 rtl:rotate-180" />
            {t("lessons.back_to_all")}
          </Link>
        </Button>
      </div>
    );
  }

  const totalLessons = allLessons.length;
  const currentIndex = allLessons.findIndex(
    (item) => item.lessonCode === lesson.lessonCode,
  );
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex >= 0 && currentIndex < totalLessons - 1
      ? allLessons[currentIndex + 1]
      : null;
  const pageHref = (pageNumber: number) => `#section-${pageNumber}`;
  const pagesRead = user
    ? Math.min(lessonProgress?.pagesRead ?? 0, lesson.pages.length)
    : Math.min(activePage + 1, lesson.pages.length);
  const readingCompletion =
    lesson.pages.length > 0
      ? Math.round((pagesRead / lesson.pages.length) * 100)
      : 0;

  const isRtl = language === "ar";
  const ArrowStart = isRtl ? ArrowRight : ArrowLeft;
  const ArrowEnd = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div
      ref={contentRef}
      dir={isRtl ? "rtl" : "ltr"}
      className="min-h-screen rijvia-page-background"
    >
      <div className="container mx-auto px-4 py-6 md:py-8">
        <Breadcrumb
          items={[
            { label: t("nav.home"), href: "/" },
            { label: t("nav.lessons"), href: "/lessons" },
            { label: getLangTitle(lesson, language), isCurrentPage: true },
          ]}
        />

        <Button
          variant="ghost"
          size="sm"
          className="mb-5 h-11 gap-2 rounded-md"
          asChild
        >
          <Link href="/lessons">
            <ArrowStart className="h-4 w-4" />
            {t("lessons.back_to_all")}
          </Link>
        </Button>

        <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1.6fr)_360px]">
          <div className="min-w-0 space-y-5">
            <PageHeroSurface contentClassName="px-4 py-5 sm:px-5 sm:py-6">
              <div className="min-w-0 px-0 py-0">
                <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0 space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <Badge className="rounded-md bg-primary/10 px-3 py-1 text-xs font-bold text-primary hover:bg-primary/10">
                        {t("lessons.lesson")} {lesson.displayOrder}
                      </Badge>

                      <span className="text-xs font-semibold text-muted-foreground">
                        {lesson.pages.length} {t("lessons.pages")}
                      </span>
                    </div>

                    <div className="space-y-3">
                      <PageHeroTitle className="max-w-3xl leading-tight text-secondary">
                        {getLangTitle(lesson, language)}
                      </PageHeroTitle>
                      <PageHeroDescription className="max-w-3xl text-foreground/70 sm:text-base sm:leading-7">
                        {getLangDescription(lesson, language)}
                      </PageHeroDescription>
                    </div>
                  </div>

                </div>
              </div>
            </PageHeroSurface>

            {sortedPages.map((currentPage, index) => {
                const { title, content } = getPageContent(
                  currentPage,
                  language,
                );
                const paragraphs = lessonText[index].paragraphs;
                const pageLinks = lessonLinks[index];

                const imageUrl =
                  resolveLessonImageUrl(
                    currentPage.imageUrl,
                  );

                return (
                  <Fragment key={currentPage.pageNumber}>
                    {lesson.pages.length > 1 && index === lesson.pages.length - 1 ? <ArticleLearningCards locale={language} /> : null}
                  <section key={currentPage.pageNumber} id={`section-${currentPage.pageNumber}`}
                    data-lesson-page={currentPage.pageNumber} className="scroll-mt-24">
                  <PageSectionSurface className="overflow-hidden border-border/50 bg-card/95 p-0">
                    <div className="border-b border-border/40 bg-primary/[0.025] px-4 py-4 sm:px-5">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold tracking-[0.12em] text-primary">
                            {t("lessons.page_label")} {currentPage.pageNumber}
                          </div>
                          <h2 className="mt-0.5 break-words text-lg font-semibold leading-snug text-secondary sm:text-xl">
                            {/* These three fallbacks apply only while the published page lacks the text, so an edit in the CMS always wins (register R-03). */}
                            {lesson.lessonCode === "les-16" && language === "ar" && currentPage.pageNumber === 7 && title === "تجاوز الترام"
                              ? "متى يُسمح بتجاوز الترام من جهة اليسار؟"
                              : title}
                          </h2>
                        </div>
                      </div>
                    </div>

                    <div className="min-w-0 space-y-5 px-4 py-4 sm:px-5 sm:py-5">
                      {imageUrl ? (
                        <div
                          className="flex w-full items-center justify-center overflow-hidden rounded-2xl border border-border/60 bg-muted/40 p-2 sm:p-3"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={imageUrl}
                            alt={`${getLangTitle(lesson, language)} — ${title}`}
                            loading="lazy"
                            className="max-h-[420px] w-full rounded-xl object-contain"
                          />
                        </div>
                      ) : null}

                      <div className="space-y-4">
                        {lesson.lessonCode === "les-19" && language === "ar" && currentPage.pageNumber === 1 && !content.includes("ترتيب ألوان") ? (
                          <p className="break-words text-base leading-8 text-foreground/90">
                            ما هو ترتيب ألوان الإشارة الضوئية العمودية؟ في الإشارة الضوئية العمودية يكون الضوء الأحمر في الأعلى، والبرتقالي الأصفر في الوسط، والأخضر في الأسفل. أي أن الترتيب من الأعلى إلى الأسفل هو: أحمر، برتقالي، أخضر.
                          </p>
                        ) : null}
                        {lesson.lessonCode === "les-25" && language === "nl" && currentPage.pageNumber === 7 && !content.includes("Verboden parkeren") ? (
                          <h2 className="text-lg font-semibold text-secondary sm:text-xl">Verboden parkeren</h2>
                        ) : null}
                        {paragraphs.map((paragraph, paragraphIndex) => {
                          if (paragraph.bullet) {
                            return (
                              <div
                                key={paragraphIndex}
                                className="rounded-xl border border-secondary/10 bg-secondary/[0.025] px-4 py-3.5 sm:px-5"
                              >
                                <ul className="space-y-2.5">
                                  {paragraph.lines.map((item, itemIndex) => (
                                    <li key={item} className="flex items-start gap-3">
                                      <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-primary/70" />
                                      <span className="min-w-0 break-words text-[0.95rem] leading-7 text-foreground/90">
                                        <InlineLinkText text={item} links={pageLinks[paragraphIndex][itemIndex]} />
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            );
                          }

                          return (
                            <p
                              key={paragraphIndex}
                              className="break-words text-base leading-8 text-foreground/90"
                            >
                              <InlineLinkText text={paragraph.lines[0]} links={pageLinks[paragraphIndex][0]} />
                            </p>
                          );
                        })}
                      </div>

                    </div>
                  </PageSectionSurface>
                  </section>
                  {lesson.pages.length === 1 ? <ArticleLearningCards locale={language} /> : null}
                  </Fragment>
                );
              })}

            <div
              className={cn(
                "grid gap-3",
                prevLesson && nextLesson && "md:grid-cols-2",
              )}
            >
              {prevLesson ? (
                <Button
                  variant="outline"
                  className="w-full min-w-0 justify-between rounded-2xl px-4 py-6 sm:px-5"
                  asChild
                >
                  <Link href={`/lessons/${prevLesson.lessonCode}`}>
                    <span className="inline-flex shrink-0 items-center gap-2">
                      <ArrowStart className="h-4 w-4" />
                      {t("lessons.previous")}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {getLangTitle(prevLesson, language)}
                    </span>
                  </Link>
                </Button>
              ) : null}

              {nextLesson && (
                <Button
                  className="w-full min-w-0 justify-between rounded-2xl px-4 py-6 shadow-sm sm:px-5"
                  asChild
                >
                  <Link href={`/lessons/${nextLesson.lessonCode}`}>
                    <span className="truncate text-xs text-primary-foreground">
                      {getLangTitle(nextLesson, language)}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-2">
                      {t("lessons.next")}
                      <ArrowEnd className="h-4 w-4" />
                    </span>
                  </Link>
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-4 lg:sticky lg:top-[91px] lg:self-start" role="complementary" aria-label={t("lessons.pages_overview")}>
            <PageSectionSurface title={t("lessons.your_progress")} className="bg-card/95" contentClassName="space-y-2.5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm text-muted-foreground">
                    {t("lessons.lesson_progress")}
                  </div>
                  <div className="mt-1 text-2xl font-semibold text-foreground">
                    {pagesRead} / {lesson.pages.length}
                  </div>
                </div>
                <div className="rounded-2xl bg-primary/10 px-3 py-2 text-sm font-bold text-primary">
                  {readingCompletion}%
                </div>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-500"
                  style={{ width: `${readingCompletion}%` }}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <PageMetricCard
                  className="p-3"
                  icon={<FileText className="h-4 w-4" />}
                  label={t("lessons.pages")}
                  value={lesson.pages.length}
                />
                <PageMetricCard
                  className="p-3"
                  icon={<BookOpen className="h-4 w-4" />}
                  label={t("lessons.lesson")}
                  value={`${lesson.displayOrder} / ${totalLessons || 1}`}
                />
              </div>
            </PageSectionSurface>

            <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2">
              <Button
                className="h-11 min-w-0 justify-center gap-2 whitespace-normal px-3 text-center text-[12px] font-bold shadow-sm sm:text-[13px]"
                asChild
              >
                <Link href="/exam">
                  <span>{t("lessons.take_exam")}</span>
                  <ArrowEnd className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                variant="outline"
                className="h-11 min-w-0 justify-center gap-2 whitespace-normal px-3 text-center text-[12px] font-bold sm:text-[13px]"
                asChild
              >
                <Link href="/traffic-signs">
                  <span>{t("lessons.view_signs")}</span>
                  <BookOpen className="h-4 w-4" />
                </Link>
              </Button>
            </div>

            <PageSectionSurface
              title={t("lessons.pages_overview")}
              className="bg-card/95"
              contentClassName="lg:max-h-[40vh] lg:overflow-y-auto lg:pe-1"
            >
              {[...lesson.pages]
                .sort((a, b) => a.pageNumber - b.pageNumber)
                .map((page, index) => (
                <a
                  key={page.pageNumber}
                  href={pageHref(page.pageNumber)}
                  aria-current={
                    activePage === index
                      ? "location"
                      : undefined
                  }
                  className={cn(
                    "w-full rounded-xl px-3 py-2.5 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                    isRtl ? "text-right" : "text-left",
                    activePage === index
                      ? "font-bold text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "mt-0.5 inline-flex h-6 min-w-6 items-center justify-center rounded-full text-[11px] font-bold shadow-sm transition-colors",
                        activePage === index
                          ? "bg-primary text-primary-foreground"
                          : "bg-background text-muted-foreground",
                      )}
                    >
                      {page.pageNumber}
                    </span>
                    <span className="line-clamp-2">
                      {getLangTitle(page, language)}
                    </span>
                  </div>
                </a>
              ))}
            </PageSectionSurface>


          </div>
        </div>
      </div>
    </div>
  );
}
