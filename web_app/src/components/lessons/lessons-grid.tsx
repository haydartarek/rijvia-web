"use client";

import Link from "@/components/localized-link";
import { useLanguage } from "@/contexts/language-context";
import { ArrowRight, BookOpen } from "lucide-react";
import { Lesson } from "@/lib/types";
import type { HomeLessonOverviewItem } from "@/lib/home-lessons-overview";
import { LessonCategoryExamLink } from "./lesson-category-exam-link";

// ─── Types ───────────────────────────────────────────────

type LangCode = "en" | "ar" | "nl" | "fr";

// ─── Helpers ─────────────────────────────────────────────

function getLessonTitle(lesson: Lesson, lang: LangCode): string {
  const map: Record<LangCode, string> = {
    en: lesson.titleEn,
    ar: lesson.titleAr,
    nl: lesson.titleNl,
    fr: lesson.titleFr,
  };
  return map[lang] ?? lesson.titleEn;
}

function getLessonDescription(lesson: Lesson, lang: LangCode): string {
  const map: Record<LangCode, string> = {
    en: lesson.descriptionEn,
    ar: lesson.descriptionAr,
    nl: lesson.descriptionNl,
    fr: lesson.descriptionFr,
  };
  return map[lang] ?? lesson.descriptionEn ?? "";
}

// ─── Component ───────────────────────────────────────────

export function LessonsGrid({ lessons, theoryOverview = [] }: {
  lessons: Lesson[]; theoryOverview?: HomeLessonOverviewItem[];
}) {
  const { language, t } = useLanguage();
  const lang = language as LangCode;
  const isRtl = lang === "ar";

  return (
    <ul className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm">
      {lessons.map((lesson) => {
        const title = getLessonTitle(lesson, lang);
        const description = getLessonDescription(lesson, lang);
        const category = theoryOverview.find((item) => item.id === lesson.id)?.categories
          .find((item) => item.primary);

        return (
          <li
            key={lesson.id}
            className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 gap-y-2 border-b border-border/60 px-4 py-3 last:border-b-0 sm:grid-cols-[3rem_minmax(0,1fr)_auto] sm:items-center sm:px-6 sm:py-4"
          >
            <span className="self-start pt-0.5 text-lg font-semibold tabular-nums text-primary sm:self-center">
              <span className="sr-only">{t("lessons.lesson")} </span>
              {lesson.displayOrder}
            </span>

            <div className="min-w-0">
              <h2 className="break-words text-base font-bold leading-6 text-foreground">
                {title}
              </h2>
              <p className="mt-1 hidden text-sm leading-6 text-muted-foreground sm:line-clamp-2">
                {description}
              </p>
              {(lesson.totalPages ?? 0) > 0 && (
                <span className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  {lesson.totalPages} {t("lessons.pages")}
                </span>
              )}
            </div>

            <div className="col-start-2 flex flex-wrap items-center gap-3 sm:col-start-3 sm:row-start-1">
              <Link
                href={`/lessons/${lesson.lessonCode}`}
                className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-primary"
              >
                {t("lessons.read_lesson")}
                <ArrowRight
                  className={`h-4 w-4 ${isRtl ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </Link>
              {category ? <LessonCategoryExamLink category={category} /> : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
