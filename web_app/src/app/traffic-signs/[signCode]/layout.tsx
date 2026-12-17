import { getRequestLocale } from "@/lib/server/request-locale";
import type { Metadata } from "next";
import { getLocalizedTrafficSignSeo } from "@/lib/learning-seo-copy";
import {
  DEFAULT_APP_URL,
  getAlternateOpenGraphLocales,
  getOpenGraphLocale,
} from "@/lib/site-copy";
import {
  buildAbsoluteUrl,
  serializeJsonLd,
  toMetadataDescription,
} from "@/lib/seo";
import { getPublicTrafficSign, getPublicTrafficSigns } from "@/lib/server/public-catalog";
import { buildLocalizedUrl } from "@/lib/i18n-routing";
import { getLocalizedAlternates } from "@/lib/localized-seo";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || DEFAULT_APP_URL;

type SignLayoutProps = Readonly<{
  children: React.ReactNode;
  params: Promise<{ signCode: string }>;
}>;

export async function generateMetadata({
  params,
}: Pick<SignLayoutProps, "params">): Promise<Metadata> {
  const { signCode } = await params;
  const sign = await getPublicTrafficSign(signCode);

  if (!sign) {
    // Lookup failed: a truly missing sign already got its HTTP 404 from the
    // proxy (lib/server/catalog-route-status.ts), so this is an outage. Do not
    // mark a real sign noindex, and keep it canonical to itself (not to the
    // /traffic-signs listing it would inherit from the segment layout).
    const locale = await getRequestLocale();
    return {
      alternates: getLocalizedAlternates(
        `/traffic-signs/${encodeURIComponent(signCode)}`,
        locale,
        APP_URL,
      ),
    };
  }

  const locale = await getRequestLocale();
  const copy = getLocalizedTrafficSignSeo(sign, locale, await getPublicTrafficSigns());

  const routeCode = sign.routeCode || sign.signCode;
  const routePath = `/traffic-signs/${encodeURIComponent(routeCode)}`;
  const canonical = buildLocalizedUrl(routePath, locale, APP_URL);
  const description = toMetadataDescription(
    copy.description,
    copy.fallbackDescription,
  );
  const image = buildAbsoluteUrl(sign.imageUrl, APP_URL);
  const title = copy.title;

  return {
    title: { absolute: title },
    description,
    alternates: getLocalizedAlternates(routePath, locale, APP_URL),
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "Rijvia",
      locale: getOpenGraphLocale(locale),
      alternateLocale: getAlternateOpenGraphLocales(locale),
      type: "article",
      images: [{ url: image, alt: copy.imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    robots: { index: true, follow: true },
  };
}

export default async function SignLayout({
  children,
  params,
}: SignLayoutProps) {
  const { signCode } = await params;
  const sign = await getPublicTrafficSign(signCode);

  if (!sign) {
    return children;
  }

  const locale = await getRequestLocale();
  const copy = getLocalizedTrafficSignSeo(sign, locale);

  const routeCode = sign.routeCode || sign.signCode;
  const routePath = `/traffic-signs/${encodeURIComponent(routeCode)}`;
  const canonical = buildLocalizedUrl(routePath, locale, APP_URL);
  const image = buildAbsoluteUrl(sign.imageUrl, APP_URL);
  const description = toMetadataDescription(
    copy.description,
    copy.fallbackDescription,
  );
  const schemas = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: copy.homeLabel,
          item: buildLocalizedUrl("/", locale, APP_URL),
        },
        {
          "@type": "ListItem",
          position: 2,
          name: copy.indexLabel,
          item: buildLocalizedUrl("/traffic-signs", locale, APP_URL),
        },
        {
          "@type": "ListItem",
          position: 3,
          name: copy.name,
          item: canonical,
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "LearningResource",
      "@id": `${canonical}#learning-resource`,
      mainEntityOfPage: canonical,
      name: copy.name,
      description,
      url: canonical,
      image,
      inLanguage: locale,
      learningResourceType: copy.learningResourceType,
      educationalUse: copy.educationalUse,
      about: {
        "@type": "DefinedTerm",
        name: copy.name,
        termCode: sign.signCode,
      },
      isPartOf: { "@id": `${APP_URL}/#website` },
    },
  ];

  return (
    <>
      {schemas.map((schema) => (
        <script
          key={schema["@type"]}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
        />
      ))}
      {children}
    </>
  );
}
