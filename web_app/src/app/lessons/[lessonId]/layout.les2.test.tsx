import { generateMetadata } from "./layout";
import { getPublicLesson } from "@/lib/server/public-catalog";
import { getRequestLocale } from "@/lib/server/request-locale";

jest.mock("@/lib/server/public-catalog", () => ({ getPublicLesson: jest.fn() }));
jest.mock("@/lib/server/request-locale", () => ({ getRequestLocale: jest.fn() }));

const cases = [
  ["nl", "Rijbewijs B behalen: theorie, M36, M18, praktijk | Rijvia", "Rijbewijs B in Vlaanderen: theorie-examen vanaf 17 jaar, voorlopig rijbewijs M36 of M18, praktijkexamen en definitief rijbewijs. Alle stappen op een rij."],
  ["en", "Category B Licence in Belgium: Steps, M36, M18 | Rijvia", "Category B licence in Flanders: theory test from 17, provisional licence M36 or M18, practical test and full licence. All the steps explained."],
  ["fr", "Permis B en Belgique : étapes, M36, M18, pratique | Rijvia", "Permis B en Flandre : examen théorique dès 17 ans, permis provisoire M36 ou M18, examen pratique et permis définitif. Toutes les étapes."],
  ["ar", "رخصة القيادة B في بلجيكا: الخطوات وM36 وM18 | Rijvia", "رخصة القيادة B في فلاندرز: الامتحان النظري من 17 سنة، الرخصة المؤقتة M36 أو M18، الامتحان العملي والرخصة النهائية. كل الخطوات."],
] as const;

describe("les-2 metadata", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(getPublicLesson).mockResolvedValue({
      lessonCode: "les-2",
      titleNl: "Rijbewijs B Intro",
      titleEn: "Category B introduction",
      titleFr: "Introduction au permis B",
      titleAr: "مقدمة رخصة القيادة B",
      descriptionNl: "Original Dutch description",
      descriptionEn: "Original English description",
      descriptionFr: "Original French description",
      descriptionAr: "الوصف السابق",
    } as Awaited<ReturnType<typeof getPublicLesson>>);
  });

  it.each(cases)("sets the approved %s title and description", async (locale, title, description) => {
    jest.mocked(getRequestLocale).mockResolvedValue(locale);
    const metadata = await generateMetadata({ params: Promise.resolve({ lessonId: "les-2" }) });

    expect(metadata.title).toEqual({ absolute: title });
    expect(metadata.description).toBe(description);
    expect(metadata.openGraph?.title).toBe(title);
    expect(metadata.openGraph?.description).toBe(description);
    expect(metadata.twitter?.description).toBe(description);
    expect(metadata.alternates?.canonical).toBe(`https://rijvia.be/${locale === "en" ? "" : `${locale}/`}lessons/les-2`);
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });
});
