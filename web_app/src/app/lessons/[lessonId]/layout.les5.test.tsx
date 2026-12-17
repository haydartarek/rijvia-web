import { generateMetadata } from "./layout";
import { getLessonSearchCopy } from "@/lib/learning-seo-copy";
import { getPublicLesson } from "@/lib/server/public-catalog";
import { getRequestLocale } from "@/lib/server/request-locale";

jest.mock("@/lib/server/public-catalog", () => ({ getPublicLesson: jest.fn() }));
jest.mock("@/lib/server/request-locale", () => ({ getRequestLocale: jest.fn() }));

// The Arabic title keeps the site-wide "| Rijvia" brand suffix (see layout.ar-ctr/les1-4 tests).
const cases = [
  ["nl", "Fietspad en voorrang: regels voor fietsers | Rijvia", "Leer het verschil tussen een fietspad en fietssuggestiestrook, wie voorrang heeft bij een oversteekplaats en welke regels gelden in een fietszone."],
  ["fr", "Piste cyclable et priorité des cyclistes | Rijvia", "Découvrez les règles des pistes cyclables, les priorités aux passages pour cyclistes et les bandes cyclables suggérées en Belgique."],
  ["en", "Cycle Paths and Cyclist Priority in Belgium | Rijvia", "Learn Belgian cycle path rules, cyclist crossing priorities, advisory cycle lanes and cycle zones for your category B driving theory exam."],
  ["ar", "مسار الدراجات وأولوية عبورها في بلجيكا | Rijvia", "تعلم قواعد مسارات الدراجات والفرق بين المسار الإلزامي والممر الإرشادي وأولوية عبور الدراجات استعدادًا لامتحان السياقة النظري في بلجيكا."],
] as const;

const outdated = /rijbaan|rijstrook|ritsen|zipper|fermeture|alternance|chaussée|voies|الاندماج|الطريق والممرات/iu;

describe("les-5 metadata", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(getPublicLesson).mockResolvedValue({
      lessonCode: "les-5",
      titleNl: "Rijbaan en rijstroken",
      titleEn: "Roadway and Traffic Lanes",
      titleFr: "Chaussée et bandes de circulation",
      titleAr: "الطريق والممرات",
      descriptionNl: "Oude beschrijving over rijstroken",
      descriptionEn: "Old description about traffic lanes",
      descriptionFr: "Ancienne description des bandes de circulation",
      descriptionAr: "وصف قديم عن المسارات",
    } as Awaited<ReturnType<typeof getPublicLesson>>);
  });

  it.each(cases)("sets the approved %s title and description", async (locale, title, description) => {
    jest.mocked(getRequestLocale).mockResolvedValue(locale);
    const metadata = await generateMetadata({ params: Promise.resolve({ lessonId: "les-5" }) });

    expect(metadata.title).toEqual({ absolute: title });
    expect(metadata.description).toBe(description);
    expect([...String(metadata.description)].length).toBeLessThanOrEqual(160);
    expect(metadata.openGraph?.title).toBe(title);
    expect(metadata.openGraph?.description).toBe(description);
    expect(metadata.twitter?.title).toBe(title);
    expect(metadata.twitter?.description).toBe(description);
    expect(metadata.alternates?.canonical).toBe(`https://rijvia.be/${locale === "en" ? "" : `${locale}/`}lessons/les-5`);
    expect(metadata.robots).toEqual({ index: true, follow: true });
    expect(String(metadata.title && (metadata.title as { absolute: string }).absolute)).not.toMatch(outdated);
  });

  it.each(cases)("lets valid published CMS SEO override the %s fallback", async (locale) => {
    jest.mocked(getRequestLocale).mockResolvedValue(locale);
    jest.mocked(getPublicLesson).mockResolvedValue({
      lessonCode: "les-5",
      publishedSeo: { [locale]: { title: "CMS titel", description: "CMS beschrijving" } },
    } as unknown as Awaited<ReturnType<typeof getPublicLesson>>);
    const metadata = await generateMetadata({ params: Promise.resolve({ lessonId: "les-5" }) });

    expect(metadata.title).toEqual({ absolute: "CMS titel | Rijvia" });
    expect(metadata.description).toBe("CMS beschrijving");
  });

  it.each(["nl", "fr", "en", "ar"] as const)("keeps %s search copy on cycle paths and crossings only", (locale) => {
    const copy = getLessonSearchCopy("les-5", locale);

    expect(copy).toBeDefined();
    const text = [copy?.title, copy?.description, copy?.heading, ...(copy?.paragraphs ?? [])].join(" ");
    expect(text).toMatch(/D7/);
    expect(text).toMatch(/A25/);
    expect(text).toMatch(/F50/);
    expect(text).not.toMatch(/rijstrook|ritsen|zipper|fermeture éclair|insertion en alternance|الاندماج بالتناوب/iu);
    expect(new Set(copy?.paragraphs).size).toBe(copy?.paragraphs.length);
  });
});
