import { generateMetadata } from "./layout";
import { getPublicLesson } from "@/lib/server/public-catalog";
import { getRequestLocale } from "@/lib/server/request-locale";

jest.mock("@/lib/server/public-catalog", () => ({ getPublicLesson: jest.fn() }));
jest.mock("@/lib/server/request-locale", () => ({ getRequestLocale: jest.fn() }));

const cases = [
  ["nl", "Rijstroken, ritsen en busstrook uitgelegd | Rijvia", "Hoe herken je rijstroken, wanneer moet je ritsen, wie mag op de busstrook en wat is een verdrijvingsvlak? Regels en borden voor het examen."],
  ["en", "Traffic Lanes, Zipper Merge, Bus Lane | Rijvia", "How do you recognise traffic lanes, when must you zipper merge, who may use a bus lane and what is a hatched area? Belgian rules and signs."],
  ["fr", "Bandes de circulation, insertion en alternance | Rijvia", "Bandes de circulation, insertion en alternance, bande bus et zone d’évitement : les règles et panneaux à connaître pour l’examen théorique."],
  ["ar", "المسارات والاندماج بالتناوب ومسار الحافلات | Rijvia", "كيف تميّز مسارات السير؟ متى يجب الاندماج بالتناوب (ritsen)؟ من يستعمل مسار الحافلات؟ وما منطقة الخطوط المائلة؟ القواعد والإشارات في بلجيكا."],
] as const;

describe("les-4 metadata", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(getPublicLesson).mockResolvedValue({
      lessonCode: "les-4",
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
    const metadata = await generateMetadata({ params: Promise.resolve({ lessonId: "les-4" }) });

    expect(metadata.title).toEqual({ absolute: title });
    expect(metadata.description).toBe(description);
    expect(metadata.openGraph?.title).toBe(title);
    expect(metadata.openGraph?.description).toBe(description);
    expect(metadata.twitter?.description).toBe(description);
    expect(metadata.alternates?.canonical).toBe(`https://rijvia.be/${locale === "en" ? "" : `${locale}/`}lessons/les-4`);
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });
});
