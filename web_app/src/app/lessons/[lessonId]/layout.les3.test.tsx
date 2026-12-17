import { generateMetadata } from "./layout";
import { getPublicLesson } from "@/lib/server/public-catalog";
import { getRequestLocale } from "@/lib/server/request-locale";

jest.mock("@/lib/server/public-catalog", () => ({ getPublicLesson: jest.fn() }));
jest.mock("@/lib/server/request-locale", () => ({ getRequestLocale: jest.fn() }));

const cases = [
  ["nl", "Rijbaan, middenrijbaan en zijdelingse strook | Rijvia", "Wat is de openbare weg, de rijbaan, een middenrijbaan en een zijdelingse strook? Uitleg met maximumsnelheden per gewest en gevaarsborden."],
  ["en", "Carriageway, Central Carriageway, Lateral Strip | Rijvia", "What are the public road, the carriageway, a central carriageway and a lateral strip? Belgian rules, speed limits per region and warning signs."],
  ["fr", "Chaussée à voie centrale et bande latérale | Rijvia", "Voie publique, chaussée, chaussée à voie centrale et bande latérale : définitions, vitesses maximales par région et panneaux de danger."],
  ["ar", "الطريق العام والـrijbaan والـmiddenrijbaan | Rijvia", "ما هو الطريق العام والـrijbaan والـmiddenrijbaan والـzijdelingse strook؟ القواعد في بلجيكا والسرعات القصوى لكل إقليم وإشارات الخطر."],
] as const;

describe("les-3 metadata", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(getPublicLesson).mockResolvedValue({
      lessonCode: "les-3",
      titleNl: "Old Dutch lesson title",
      titleEn: "Old English lesson title",
      titleFr: "Ancien titre français",
      titleAr: "العنوان السابق",
      descriptionNl: "Old Dutch description",
      descriptionEn: "Old English description",
      descriptionFr: "Ancienne description française",
      descriptionAr: "الوصف السابق",
    } as Awaited<ReturnType<typeof getPublicLesson>>);
  });

  it.each(cases)("sets the approved %s title and description", async (locale, title, description) => {
    jest.mocked(getRequestLocale).mockResolvedValue(locale);
    const metadata = await generateMetadata({ params: Promise.resolve({ lessonId: "les-3" }) });

    expect(metadata.title).toEqual({ absolute: title });
    expect(metadata.description).toBe(description);
    expect(metadata.openGraph?.title).toBe(title);
    expect(metadata.openGraph?.description).toBe(description);
    expect(metadata.twitter?.description).toBe(description);
    expect(metadata.alternates?.canonical).toBe(`https://rijvia.be/${locale === "en" ? "" : `${locale}/`}lessons/les-3`);
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });
});
