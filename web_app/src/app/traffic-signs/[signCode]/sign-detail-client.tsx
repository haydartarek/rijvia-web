"use client";

import { useLocalizedRouter } from "@/hooks/use-localized-router";

import { useEffect, useState } from "react";
import Link from "@/components/localized-link";
import { InlineLinkText } from "@/components/seo/inline-link-text";
import { planSignLinks } from "@/components/seo/contextual-links";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CircleAlert,
  Route,
  Shapes,
  Trophy,
} from "lucide-react";
import Breadcrumb from "@/components/ui/breadcrumb";
import { PageHeroSurface, PageHeroTitle } from "@/components/ui/page-surface";
import { SignImage } from "@/components/traffic-signs/sign-image";
import { RoadSignFavoriteButton } from "@/components/traffic-signs/road-sign-favorite-button";
import { ServiceUnavailableBanner } from "@/components/ui/service-unavailable-banner";
import { LoadErrorState } from "@/components/ui/load-error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";
import { apiClient, isServiceUnavailable, logApiError } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/constants";
import {
  getSignExamStatus,
  getSignExamStatusClasses,
} from "@/lib/sign-exam-status";
import { resolveTrafficSignImage } from "@/lib/sign-image-resolver";
import {
  getTrafficSignDescription,
  getTrafficSignDriverGuidance,
  getTrafficSignExceptions,
  getTrafficSignGroupInfo,
  getTrafficSignName,
  getTrafficSignSummary,
} from "@/lib/traffic-sign-presentation";
import type { TrafficSign } from "@/lib/types";
import { getSignStatus, type SignUserProgress } from "@/services";

type Lang = "en" | "ar" | "nl" | "fr";

function LoadingState() {
  const { t } = useLanguage();

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="min-h-screen rijvia-page-background"
    >
      <span className="sr-only">{t("common.loading")}</span>
      <div className="container mx-auto px-4 py-8 md:py-10">
        <div className="space-y-6">
          <div className="h-5 w-56 animate-pulse rounded-full bg-muted" />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_380px]">
            <div className="rounded-3xl border border-border/60 bg-card p-8 shadow-sm">
              <div className="space-y-4">
                <div className="h-7 w-32 animate-pulse rounded-full bg-muted" />
                <div className="h-12 w-2/3 animate-pulse rounded-2xl bg-muted" />
                <div className="h-24 w-full animate-pulse rounded-2xl bg-muted" />
              </div>
            </div>
            <div className="rounded-3xl border border-border/60 bg-card p-8 shadow-sm">
              <div className="mx-auto h-64 w-64 animate-pulse rounded-3xl bg-muted" />
            </div>
          </div>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_360px]">
            <div className="space-y-6">
              <div className="h-72 animate-pulse rounded-3xl bg-card" />
              <div className="h-72 animate-pulse rounded-3xl bg-card" />
            </div>
            <div className="space-y-6">
              <div className="h-56 animate-pulse rounded-3xl bg-card" />
              <div className="h-80 animate-pulse rounded-3xl bg-card" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TrafficSignDetailClient({
  initialSign,
  availableLessonCodes = [],
  availableSignCodes = [],
}: Readonly<{
  initialSign: TrafficSign | null;
  availableLessonCodes?: readonly string[];
  availableSignCodes?: readonly string[];
}>) {
  const params = useParams<{ signCode: string }>();
  const routeParam = params.signCode;
  const router = useLocalizedRouter();
  const { t, language, isRTL } = useLanguage();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const currentLanguage = (["nl", "en", "ar", "fr"] as Lang[]).includes(
    language as Lang,
  )
    ? (language as Lang)
    : "en";

  const [sign, setSign] = useState<TrafficSign | null>(initialSign);
  const [signProgress, setSignProgress] = useState<SignUserProgress | null>(
    null,
  );
  const [loading, setLoading] = useState(initialSign === null);
  const [serviceUnavailable, setServiceUnavailable] = useState(false);
  const [error, setError] = useState(false);
  const [fetchKey, setFetchKey] = useState(0);
  const requestedCode = routeParam.trim();

  useEffect(() => {
    if (fetchKey === 0 && initialSign) {
      return;
    }

    let cancelled = false;

    apiClient
      .get<TrafficSign>(API_ENDPOINTS.TRAFFIC_SIGNS.DETAIL(requestedCode))
      .then((response) => {
        if (!cancelled) {
          setSignProgress(null);
          setSign(response.data);
        }
      })
      .catch((apiError) => {
        logApiError("Failed to load traffic sign detail", apiError);
        if (!cancelled) {
          if (isServiceUnavailable(apiError)) {
            setServiceUnavailable(true);
          } else {
            setError(true);
          }
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fetchKey, initialSign, requestedCode]);

  useEffect(() => {
    if (!sign) {
      return;
    }

    if (authLoading) {
      return;
    }

    if (!isAuthenticated) {
      return;
    }

    let cancelled = false;

    const progressIdentifier = sign.routeCode ?? sign.signCode ?? routeParam;

    getSignStatus(progressIdentifier, { skipAuthRedirect: true })
      .then((progress) => {
        if (!cancelled) {
          setSignProgress(progress);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSignProgress(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated, routeParam, sign]);

  useEffect(() => {
    if (!sign) {
      return;
    }

    const canonicalCode = sign.routeCode;
    if (!canonicalCode || routeParam === canonicalCode) {
      return;
    }

    router.replace(`/traffic-signs/${canonicalCode}`);
  }, [routeParam, router, sign]);

  const routeCode = sign?.routeCode ?? routeParam;
  const isCurrentSignLoaded =
    !!sign &&
    requestedCode.toLowerCase() === routeCode.toLowerCase();

  if (serviceUnavailable) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <ServiceUnavailableBanner
          onRetry={() => {
            setServiceUnavailable(false);
            setLoading(true);
            setError(false);
            setFetchKey((current) => current + 1);
          }}
          className="max-w-xl"
        />
      </div>
    );
  }

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <LoadErrorState
        onRetry={() => {
          setError(false);
          setLoading(true);
          setFetchKey((current) => current + 1);
        }}
        secondaryAction={
          <Button variant="outline" asChild>
            <Link href="/traffic-signs">{t("sign_detail.back_to_all")}</Link>
          </Button>
        }
      />
    );
  }

  if (!sign || !isCurrentSignLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="max-w-md rounded-3xl border border-border/60 bg-card p-8 text-center shadow-sm">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Shapes className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-semibold text-foreground">
            {t("sign_detail.not_found")}
          </h1>
          <div className="mt-6">
            <Button asChild className="rounded-xl">
              <Link href="/traffic-signs">
                {isRTL ? (
                  <ArrowRight className="me-2 h-4 w-4" />
                ) : (
                  <ArrowLeft className="me-2 h-4 w-4" />
                )}
                {t("sign_detail.back_to_all")}
              </Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const { info, style } = getTrafficSignGroupInfo(sign);
  const currentName = getTrafficSignName(sign, currentLanguage);
  const currentDescription = getTrafficSignDescription(
    sign,
    currentLanguage,
  );
  const currentSummary = getTrafficSignSummary(sign, currentLanguage);
  const currentDriverGuidance = getTrafficSignDriverGuidance(
    sign,
    currentLanguage,
  );
  const currentExceptions = getTrafficSignExceptions(sign, currentLanguage);
  const [descriptionLinks, guidanceLinks, ...exceptionLinks] = planSignLinks({
    signCode: sign.routeCode,
    language: currentLanguage,
    blocks: [currentDescription ?? "", currentDriverGuidance ?? "", ...(currentExceptions ?? [])],
    signCodes: availableSignCodes,
    lessonCodes: availableLessonCodes,
  });
  const breadcrumbItems = [
    { label: t("nav.home"), href: "/" },
    { label: t("nav.traffic_signs"), href: "/traffic-signs" },
    { label: currentName, href: `/traffic-signs/${routeCode}` },
  ];
  const examStatus = getSignExamStatus(signProgress);
  const progressLoading = authLoading;
  const examQuestionsCount =
    sign.exam1TotalQuestions ?? signProgress?.exam1TotalQuestions ?? null;
  const examPassingScore =
    sign.exam1PassingScore ?? signProgress?.exam1PassingScore ?? null;
  const examPassingPercentage =
    examQuestionsCount && examPassingScore != null
      ? Math.round((examPassingScore / examQuestionsCount) * 100)
      : null;
  const examSummaryText =
    examQuestionsCount && examPassingPercentage != null
      ? `${
          currentLanguage === "ar"
            ? `${examQuestionsCount} أسئلة، ودرجة النجاح ${examPassingPercentage}٪`
            : `${t("sign_quiz.questions_count").replace("{n}", examQuestionsCount.toString())} • ${t("sign_quiz.pass_score").replace("{score}", examPassingPercentage.toString())}`
        }${signProgress?.exam1BestScorePct != null ? ` • ${t("sign_quiz.best_score").replace("{score}", Math.round(signProgress.exam1BestScorePct).toString())}` : ""}`
      : progressLoading
        ? t("common.loading")
        : t("sign_quiz.exam_config_pending");

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto space-y-4 px-4 py-5 md:space-y-5 md:py-7">
        <Breadcrumb items={breadcrumbItems} />

        <PageHeroSurface contentClassName="px-4 py-4 sm:px-5 sm:py-5">
          <div className="grid gap-5 xl:grid-cols-[240px_minmax(0,1fr)] xl:items-center">
            <div className="rounded-3xl border border-border/60 bg-background/80 p-3 shadow-sm">
              <div className="rounded-2xl border border-border/60 bg-muted/20 p-3">
                <div className="relative mx-auto aspect-square w-full max-w-[220px]">
                  <SignImage
                    src={resolveTrafficSignImage(sign)}
                    alt={currentName}
                    className="object-contain p-3"
                    preload
                  />
                </div>
              </div>
            </div>

            <div className="space-y-5">
              <span
                className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${style.chip}`}
              >
                {info.title[currentLanguage]}
              </span>

              <div className="space-y-3">
                <PageHeroTitle className="max-w-4xl text-balance">
                  {currentName}
                </PageHeroTitle>
                {currentSummary ? (
                  <p
                    dir={currentLanguage === "ar" ? "rtl" : "ltr"}
                    className="max-w-3xl text-sm leading-7 text-muted-foreground md:text-base"
                  >
                    {currentSummary}
                  </p>
                ) : null}
              </div>
              <RoadSignFavoriteButton signId={sign.id} />
            </div>
          </div>
        </PageHeroSurface>

        <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.35fr)_320px]">
          <div className="min-w-0 space-y-4">
            <Card className="gap-3 rounded-3xl border border-border/60 py-4 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg font-semibold sm:text-xl">
                  {t("sign_detail.overview")}
                </CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-border/60">
                <section className="pb-4">
                  <p className="text-xs font-semibold text-muted-foreground">
                    {t("sign_detail.meaning")}
                  </p>
                  {currentDescription ? (
                    <p
                      dir={currentLanguage === "ar" ? "rtl" : "ltr"}
                      className="mt-2 whitespace-pre-line text-sm leading-7 text-foreground sm:text-base"
                    >
                      <InlineLinkText text={currentDescription} links={descriptionLinks} />
                    </p>
                  ) : (
                    <p className="text-sm italic text-muted-foreground">
                      {t("sign_detail.no_meaning")}
                    </p>
                  )}
                </section>

                <section className="py-4">
                  <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                    <Route className="h-4 w-4 text-primary" />
                    {t("sign_detail.guidance")}
                  </h2>
                  <p
                    dir={currentLanguage === "ar" ? "rtl" : "ltr"}
                    className="mt-2 whitespace-pre-line text-sm leading-7 text-foreground sm:text-base"
                  >
                    <InlineLinkText text={currentDriverGuidance ?? ""} links={guidanceLinks} />
                  </p>
                </section>

                {currentExceptions.length > 0 ? (
                  <section className="pt-4">
                    <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
                      <CircleAlert className="h-4 w-4 text-amber-600" />
                      {t("sign_detail.exceptions")}
                    </h2>
                    <ul
                      dir={currentLanguage === "ar" ? "rtl" : "ltr"}
                      className="mt-2 space-y-2 text-sm leading-7 text-foreground sm:text-base"
                    >
                      {currentExceptions.map((exception, exceptionIndex) => (
                        <li key={exception} className="flex items-start gap-3">
                          <span
                            aria-hidden="true"
                            className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600"
                          />
                          <span>
                            <InlineLinkText text={exception} links={exceptionLinks[exceptionIndex]} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4 xl:sticky xl:top-24 xl:self-start">
            <Card className="gap-3 rounded-3xl border border-border/60 py-4 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-lg font-semibold sm:text-xl">
                  <Trophy className="h-4 w-4 text-primary" />
                  {t("sign_quiz.quiz_section_title")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-primary" />
                        <p className="font-semibold text-foreground">
                          {t("sign_quiz.practice_mode")}
                        </p>
                      </div>
                      <p className="text-sm leading-5 text-muted-foreground">
                        {t("sign_quiz.practice_desc")}
                      </p>
                    </div>
                    {!progressLoading && signProgress?.practiceCompleted && (
                      <Badge className="border border-green-200 bg-green-100 text-green-800">
                        <CheckCircle2 className="me-1 h-3 w-3" />
                        {t("sign_quiz.practice_done")}
                      </Badge>
                    )}
                  </div>

                  <Button className="mt-3 h-11 w-full rounded-xl text-sm" asChild>
                    <Link href={`/traffic-signs/${routeCode}/practice`}>
                      {signProgress?.practiceStarted &&
                      !signProgress.practiceCompleted
                        ? t("sign_quiz.continue_practice")
                        : signProgress?.practiceCompleted
                          ? t("sign_quiz.practice_again")
                          : t("sign_quiz.start_practice")}
                    </Link>
                  </Button>
                </div>

                <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1.5">
                      <p className="font-semibold text-foreground">
                        {t("sign_quiz.exam_label")}
                      </p>
                      <p className="text-sm leading-5 text-muted-foreground">
                        {examSummaryText}
                      </p>
                    </div>

                    {!progressLoading ? (
                      <Badge
                        className={`border ${getSignExamStatusClasses(examStatus.tone)}`}
                      >
                        {t(examStatus.labelKey)}
                      </Badge>
                    ) : null}
                  </div>

                  <Button
                    variant="outline"
                    className="mt-3 h-11 w-full rounded-xl text-sm"
                    asChild
                  >
                    <Link href={`/traffic-signs/${routeCode}/exam/1`}>
                      {signProgress?.exam1Attempted
                        ? t("sign_quiz.retake_exam")
                        : t("sign_quiz.start_exam")}
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
