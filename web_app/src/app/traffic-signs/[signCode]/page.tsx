import TrafficSignDetailClient from "@/app/traffic-signs/[signCode]/sign-detail-client";
import type { Metadata, ResolvingMetadata } from "next";
import { getPublicLessons, getPublicTrafficSign, getPublicTrafficSignCatalog } from "@/lib/server/public-catalog";
import RelatedLearningArticles from "@/components/content/related-learning-articles";
import { localizePathname } from "@/lib/i18n-routing";
import { getRelatedPublicArticles } from "@/lib/server/articles";
import { getRequestLocale } from "@/lib/server/request-locale";

type TrafficSignDetailPageProps = Readonly<{
  params: Promise<{ signCode: string }>;
}>;

export async function generateMetadata(
  { params }: TrafficSignDetailPageProps,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { signCode } = await params;
  const [locale, sign] = await Promise.all([
    getRequestLocale(),
    getPublicTrafficSign(signCode),
  ]);

  if (locale !== "fr" || (sign?.routeCode || sign?.signCode)?.toUpperCase() !== "C3") {
    return {};
  }

  const inherited = await parent;
  const title = "Panneau C3 Belgique : accès interdit dans les 2 sens | Rijvia";
  const description = "Panneau C3 du code de la route belge : accès interdit dans les deux sens, sauf si un panneau additionnel autorise votre catégorie ou votre usage.";

  return {
    title: { absolute: title },
    description,
    openGraph: { ...inherited.openGraph, title, description },
    twitter: { ...inherited.twitter, title, description },
  };
}

export default async function TrafficSignDetailPage({
  params,
}: TrafficSignDetailPageProps) {
  const { signCode } = await params;
  const locale = await getRequestLocale();
  const targetPath = localizePathname(
    `/traffic-signs/${encodeURIComponent(signCode)}`,
    locale,
  );
  const [sign, relatedArticles, lessons, signs] = await Promise.all([
    getPublicTrafficSign(signCode),
    getRelatedPublicArticles(locale, targetPath),
    // Only the lesson codes are needed, to link nothing that is not public.
    getPublicLessons("cached"),
    getPublicTrafficSignCatalog(),
  ]);

  return (
    <>
      <TrafficSignDetailClient
        initialSign={sign}
        availableLessonCodes={lessons.map((lesson) => lesson.lessonCode)}
        availableSignCodes={signs.map((item) => item.routeCode)}
      />
      <RelatedLearningArticles articles={relatedArticles} locale={locale} />
    </>
  );
}
