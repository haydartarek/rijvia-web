import { generateMetadata } from "@/app/lessons/[lessonId]/layout";
import { getPublicLesson } from "@/lib/server/public-catalog";
import { getRequestLocale } from "@/lib/server/request-locale";

jest.mock("@/lib/server/public-catalog", () => ({ getPublicLesson: jest.fn() }));
jest.mock("@/lib/server/request-locale", () => ({ getRequestLocale: jest.fn() }));

const fetchLesson = jest.mocked(getPublicLesson);
const requestLocale = jest.mocked(getRequestLocale);

const cases = [
  ["nl", "les-3", "Rijbaan, middenrijbaan en zijdelingse strook | Rijvia", "Wat is de openbare weg, de rijbaan, een middenrijbaan en een zijdelingse strook? Uitleg met maximumsnelheden per gewest en gevaarsborden."],
  ["nl", "les-6", "Autosnelweg: oprit, uitrit en afrit uitgelegd | Rijvia", "Hoe rijd je veilig op de autosnelweg? Leer de snelheidsregels, invoegen via de oprit, uitvoegen via de afrit of uitrit en wat je doet bij pech of file."],
  ["nl", "les-9", "Is een fiets een voertuig? Bestuurders uitgelegd | Rijvia", "Is een fiets een voertuig? Leer wanneer je een bestuurder bent, wat als voertuig telt en wat de maximaal toegelaten massa (MTM) betekent."],
  ["nl", "les-19", "Ontruimingspijl en tramlichten bij verkeerslichten | Rijvia", "Wat betekenen rood, groen en knipperend oranjegeel? Leer de groene ontruimingspijl, de lichten voor tram en openbaar vervoer en de rijstrooksignalen."],
  ["nl", "les-24", "Verkeersbord D1: verschil met eenrichtingsweg | Rijvia", "Verkeersbord D1 (gebodsbord): wat betekent verplichte rijrichting en wat is het verschil met een eenrichtingsweg? Uitleg voor het theorie-examen."],
  ["nl", "les-8", "Voetgangers, zebrapad en voetgangerszone in België | Rijvia", "Wanneer hebben voetgangers voorrang en welke regels gelden aan een zebrapad of in een voetgangerszone? Uitleg van de Belgische regels voor het examen."],
  ["nl", "les-25", "Verboden parkeren en stilstaan: de regels | Rijvia", "Wat is het verschil tussen stilstaan en parkeren in België? Leer waar parkeren verboden is en waar je je voertuig wel mag opstellen."],
  ["en", "les-27", "Blue zones, parking discs and parking signs | Rijvia", "How do you use a blue-zone parking disc in Belgium? Set the arrival time, know the two-hour limit and read the parking signs for the theory exam."],
  ["fr", "les-10", "MMA : masse maximale autorisée et masse en charge | Rijvia", "Que signifie la MMA, la masse maximale autorisée ? Comprenez la différence avec la masse en charge et ce que cela change pour le permis B en Belgique."],
  ["fr", "les-19", "Feux de circulation en Belgique et feux de tram | Rijvia", "Que signifient le feu rouge, vert, jaune-orange fixe et clignotant ? Découvrez les feux de circulation en Belgique, les flèches vertes et les feux de tram."],
  ["en", "les-19", "Belgian traffic lights: red, amber, green, arrows | Rijvia", "What do red, green, steady amber and flashing amber traffic lights mean in Belgium? Learn green arrows, lane signals and public transport lights."],
] as const;

describe("SEO wave 1 lesson metadata", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    fetchLesson.mockImplementation(async (code) => ({
      lessonCode: code,
      titleNl: "Oorspronkelijke lestitel",
      descriptionNl: "Oorspronkelijke beschrijving",
      titleFr: "Titre original",
      descriptionFr: "Description originale",
      titleEn: "Original title",
      descriptionEn: "Original description",
    }) as Awaited<ReturnType<typeof getPublicLesson>>);
  });

  it.each(cases)("sets %s/%s without changing route metadata", async (locale, lessonCode, title, description) => {
    requestLocale.mockResolvedValue(locale);
    const metadata = await generateMetadata({ params: Promise.resolve({ lessonId: lessonCode }) });

    expect(metadata.title).toEqual({ absolute: title });
    expect(metadata.description).toBe(description);
    expect(metadata.openGraph?.title).toBe(title);
    expect(metadata.twitter?.description).toBe(description);
    expect(title.length).toBeLessThanOrEqual(60);
    expect(description.length).toBeLessThanOrEqual(155);
    expect(metadata.alternates?.canonical).toBe(`https://rijvia.be/${locale === "en" ? "" : `${locale}/`}lessons/${lessonCode}`);
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });

  it("keeps metadata for a lesson outside the wave", async () => {
    requestLocale.mockResolvedValue("nl");
    const metadata = await generateMetadata({ params: Promise.resolve({ lessonId: "les-26" }) });
    expect(metadata.title).toEqual({ absolute: "Oorspronkelijke lestitel | Belgische rijtheorie | Rijvia" });
    expect(metadata.description).toBe("Oorspronkelijke beschrijving");
  });
});
