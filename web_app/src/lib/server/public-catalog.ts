import type {
  Lesson,
  LessonDetail,
  TrafficSign,
  TrafficSignCatalogItem,
} from "@/lib/types";

const DEFAULT_BACKEND_API_URL = "http://localhost:8890/api";
const CATALOG_REVALIDATE_SECONDS = 60 * 60;

export function getPublicBackendApiUrl(): string {
  const configured =
    process.env.BACKEND_URL ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    DEFAULT_BACKEND_API_URL;
  const normalized = configured.replace(/\/+$/, "");

  return normalized.endsWith("/api") ? normalized : `${normalized}/api`;
}

async function fetchPublicCatalog<T>(
  path: string,
  cacheMode: "cached" | "fresh" = "cached",
): Promise<T | null> {
  const url = `${getPublicBackendApiUrl()}/${path.replace(/^\/+/, "")}`;

  try {
    const response =
      cacheMode === "fresh"
        ? await fetch(url, {
            headers: { Accept: "application/json" },
            cache: "no-store",
          })
        : await fetch(url, {
            headers: { Accept: "application/json" },
            next: { revalidate: CATALOG_REVALIDATE_SECONDS },
          });

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function getPublicTrafficSigns(): Promise<TrafficSign[]> {
  return (await fetchPublicCatalog<TrafficSign[]>("traffic-signs")) ?? [];
}

export function toTrafficSignCatalogItem(
  sign: TrafficSign,
): TrafficSignCatalogItem {
  return {
    signCode: sign.signCode,
    routeCode: sign.routeCode,
    categoryCode: sign.categoryCode,
    nameEn: sign.nameEn,
    nameAr: sign.nameAr,
    nameNl: sign.nameNl,
    nameFr: sign.nameFr,
    descriptionEn: sign.descriptionEn,
    descriptionAr: sign.descriptionAr,
    descriptionNl: sign.descriptionNl,
    descriptionFr: sign.descriptionFr,
    imageUrl: sign.imageUrl,
  };
}

export async function getPublicTrafficSignCatalog(): Promise<
  TrafficSignCatalogItem[]
> {
  const signs = await getPublicTrafficSigns();
  return signs.map(toTrafficSignCatalogItem);
}

export async function getPublicTrafficSign(
  signCode: string,
): Promise<TrafficSign | null> {
  return fetchPublicCatalog<TrafficSign>(
    `traffic-signs/${encodeURIComponent(signCode)}`,
  );
}

export async function getPublicLessons(
  cacheMode: "cached" | "fresh" = "fresh",
): Promise<Lesson[]> {
  return (await fetchPublicCatalog<Lesson[]>("lessons", cacheMode)) ?? [];
}

export async function getPublicLesson(
  lessonCode: string,
): Promise<LessonDetail | null> {
  return fetchPublicCatalog<LessonDetail>(
    `lessons/${encodeURIComponent(lessonCode)}`,
    "fresh",
  );
}
