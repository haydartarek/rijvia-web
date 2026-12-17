import { generateMetadata } from "./layout";
import { getPublicLesson } from "@/lib/server/public-catalog";
import { getRequestLocale } from "@/lib/server/request-locale";

jest.mock("@/lib/server/public-catalog", () => ({ getPublicLesson: jest.fn() }));
jest.mock("@/lib/server/request-locale", () => ({ getRequestLocale: jest.fn() }));

const cases = [
  ["nl", "Soorten voertuigen: fiets, bromfiets, speedpedelec | Rijvia", "Soorten voertuigen in België: voortbewegingstoestel, fiets, bromfiets, speedpedelec, motorfiets en auto. Leer het onderscheid voor je theorie-examen."],
  ["en", "Types of Vehicles in Belgium: Bike, Moped, Car | Rijvia", "Types of vehicles in Belgium: mobility devices, bicycles, mopeds, speed pedelecs, motorcycles and cars. Learn the differences for your theory test."],
  ["fr", "Types de véhicules en Belgique : vélo, cyclomoteur | Rijvia", "Les types de véhicules en Belgique : engins de déplacement, cycles, cyclomoteurs, speed pedelecs, motos et voitures. Pour réussir l’examen théorique."],
  ["ar", "أنواع المركبات في بلجيكا: دراجة، مركبة آلية، سيارة | Rijvia", "أنواع المركبات في بلجيكا: وسائل التنقّل والدراجات والدراجات ذات المحرك الخفيف وspeed pedelec والدراجات النارية والسيارات. افهم الفروق قبل الامتحان النظري."],
] as const;

describe("les-1 metadata", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(getPublicLesson).mockResolvedValue({
      lessonCode: "les-1",
      titleNl: "Soorten voertuigen",
      titleEn: "Types of vehicles",
      titleFr: "Les différents types de véhicules",
      titleAr: "أنواع المركبات",
      descriptionNl: "Original Dutch description",
      descriptionEn: "Original English description",
      descriptionFr: "Original French description",
      descriptionAr: "الوصف السابق",
    } as Awaited<ReturnType<typeof getPublicLesson>>);
  });

  it.each(cases)("sets the approved %s title and description", async (locale, title, description) => {
    jest.mocked(getRequestLocale).mockResolvedValue(locale);
    const metadata = await generateMetadata({ params: Promise.resolve({ lessonId: "les-1" }) });

    expect(metadata.title).toEqual({ absolute: title });
    expect(metadata.description).toBe(description);
    expect(metadata.openGraph?.title).toBe(title);
    expect(metadata.openGraph?.description).toBe(description);
    expect(metadata.twitter?.description).toBe(description);
    expect(metadata.alternates?.canonical).toBe(`https://rijvia.be/${locale === "en" ? "" : `${locale}/`}lessons/les-1`);
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });
});
