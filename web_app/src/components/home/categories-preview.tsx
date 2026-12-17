"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import Link from "@/components/localized-link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/language-context";
import { apiClient } from "@/lib/api";
import { resolveTrafficSignImage } from "@/lib/sign-image-resolver";
import { API_ENDPOINTS, ROUTES } from "@/lib/constants";
import type { TrafficSign } from "@/lib/types";

interface Category {
  id: number;
  code: string;
  nameEn: string;
  nameAr: string;
  nameNl: string;
  nameFr: string;
  signCount: number;
}

type Lang = "en" | "ar" | "nl" | "fr";

const SKELETON_COUNT = 6;

const SECTION_OUTLINE_CTA_CLASS =
  "h-12 rounded-md border-primary/15 bg-background/85 px-8 text-sm font-semibold text-secondary shadow-sm ring-1 ring-primary/10 transition hover:border-primary/30 hover:bg-primary/5 hover:text-primary hover:shadow-md";

function getCategoryName(category: Category, language: Lang): string {
  const names: Record<Lang, string> = {
    en: category.nameEn,
    ar: category.nameAr || category.nameEn,
    nl: category.nameNl || category.nameEn,
    fr: category.nameFr || category.nameEn,
  };

  return names[language];
}

function getTrafficSignCategory(sign: TrafficSign): string {
  const explicitCategory = sign.categoryCode?.trim().toUpperCase();

  if (explicitCategory) {
    return explicitCategory;
  }

  const signCode = sign.signCode?.trim().toUpperCase() ?? "";
  const match = signCode.match(/^[A-Z]+/);

  return match?.[0] ?? "";
}

function buildRepresentativeImages(
  signs: TrafficSign[],
): Record<string, string> {
  const images: Record<string, string> = {};

  for (const sign of signs) {
    const categoryCode = getTrafficSignCategory(sign);

    if (!categoryCode || images[categoryCode]) {
      continue;
    }

    const imageUrl = resolveTrafficSignImage(sign);

    if (imageUrl) {
      const signPathIndex = imageUrl.indexOf("/images/signs/");

      images[categoryCode] =
        signPathIndex >= 0 ? imageUrl.slice(signPathIndex) : imageUrl;
    }
  }

  return images;
}

export function CategoriesPreview() {
  const { t, language, isRTL } = useLanguage();
  const lang = language as Lang;

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryImages, setCategoryImages] = useState<Record<string, string>>(
    {},
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      try {
        const categoriesResponse = await apiClient.get<Category[]>(
          API_ENDPOINTS.CATEGORIES.LIST,
        );

        if (cancelled) {
          return;
        }

        setCategories(
          categoriesResponse.data
            .filter((category) => category.signCount > 0)
            .slice(0, SKELETON_COUNT),
        );

        try {
          const signsResponse = await apiClient.get<TrafficSign[]>(
            API_ENDPOINTS.TRAFFIC_SIGNS.LIST,
          );

          if (!cancelled) {
            setCategoryImages(buildRepresentativeImages(signsResponse.data));
          }
        } catch {
          if (!cancelled) {
            setCategoryImages({});
          }
        }
      } catch {
        if (!cancelled) {
          setError(true);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadCategories();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="relative overflow-hidden bg-muted/20 py-14 sm:py-16 lg:py-20">

      <div className="container relative mx-auto px-4">
        <div className="mb-10 text-center sm:mb-12">
          <div className="mx-auto max-w-2xl">
            <h2 className="text-balance text-3xl font-semibold leading-tight tracking-tight text-secondary sm:text-4xl">
              {t("home.categories.title")}
            </h2>
          </div>

        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {Array.from({ length: SKELETON_COUNT }).map((_, index) => (
              <div
                key={index}
                className="h-36 animate-pulse rounded-2xl border border-primary/10 bg-card/80"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mx-auto max-w-2xl rounded-2xl border border-primary/10 bg-card p-8 text-center shadow-sm">
            <div className="space-y-4">
              <h3 className="text-xl font-semibold tracking-tight text-secondary">
                {t("home.categories.error_title")}
              </h3>

              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                {t("home.categories.error_desc")}
              </p>

              <Button
                variant="outline"
                size="lg"
                className={SECTION_OUTLINE_CTA_CLASS}
                asChild
              >
                <Link href={ROUTES.TRAFFIC_SIGNS}>
                  {t("home.categories.browse_signs")}
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {categories.map((category) => {
              const categoryName = getCategoryName(category, lang);
              const categoryCode = category.code.trim().toUpperCase();
              const representativeImage = categoryImages[categoryCode];

              return (
                <Link
                  key={category.id}
                  href={ROUTES.PRACTICE_CATEGORY(category.code)}
                  prefetch={false}
                  className="group rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
                >
                  <article className="relative flex min-h-36 items-center gap-5 overflow-hidden rounded-2xl border border-primary/10 bg-card/95 p-5 shadow-sm ring-1 ring-primary/[0.03] transition-colors hover:border-primary/40 sm:p-6">
                    <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-primary/10 bg-background p-2 shadow-sm ring-1 ring-primary/5 sm:h-[5.5rem] sm:w-[5.5rem]">
                      {representativeImage ? (
                        <Image
                          src={representativeImage}
                          alt=""
                          width={88}
                          height={88}
                          unoptimized
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <span
                          aria-hidden
                          className="text-xl font-semibold tracking-tight text-primary"
                        >
                          {category.code}
                        </span>
                      )}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block text-lg font-bold leading-6 tracking-tight text-secondary sm:text-xl sm:leading-7">
                        {categoryName}
                      </span>

                      <span className="mt-2.5 inline-flex rounded-md border border-primary/15 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary">
                        {t("home.categories.signs_count").replace(
                          "{count}",
                          String(category.signCount),
                        )}
                      </span>
                    </span>

                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-primary/15 bg-background text-primary shadow-sm transition group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
                      <ArrowRight
                        className={[
                          "h-4 w-4 transition-transform",
                          isRTL
                            ? "rotate-180 group-hover:-translate-x-0.5"
                            : "group-hover:translate-x-0.5",
                        ].join(" ")}
                        aria-hidden
                      />
                    </span>

                  </article>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
