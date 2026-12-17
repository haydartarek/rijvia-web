import type { ResolvingMetadata } from "next";
import { generateMetadata } from "@/app/traffic-signs/[signCode]/page";
import { getPublicTrafficSign } from "@/lib/server/public-catalog";
import { getRequestLocale } from "@/lib/server/request-locale";

jest.mock("@/app/traffic-signs/[signCode]/sign-detail-client", () => () => null);
jest.mock("@/lib/server/public-catalog", () => ({ getPublicTrafficSign: jest.fn(), getPublicLessons: jest.fn() }));
jest.mock("@/lib/server/request-locale", () => ({ getRequestLocale: jest.fn() }));
jest.mock("@/lib/server/articles", () => ({ getRelatedPublicArticles: jest.fn() }));

const fetchSign = jest.mocked(getPublicTrafficSign);
const requestLocale = jest.mocked(getRequestLocale);
const baseline = {
  title: { absolute: "Accès interdit dans les deux sens | Panneaux d'interdiction | Rijvia" },
  description: "Description française d'origine",
  alternates: {
    canonical: "https://rijvia.be/fr/traffic-signs/C3",
    languages: { en: "https://rijvia.be/traffic-signs/C3", "fr-BE": "https://rijvia.be/fr/traffic-signs/C3" },
  },
  openGraph: {
    title: "Accès interdit dans les deux sens | Panneaux d'interdiction | Rijvia",
    description: "Description française d'origine",
    url: "https://rijvia.be/fr/traffic-signs/C3",
    images: [{ url: "https://rijvia.be/images/signs/C3.png" }],
  },
  twitter: { title: "Ancien titre", description: "Description française d'origine", images: ["https://rijvia.be/images/signs/C3.png"] },
  robots: { index: true, follow: true },
};
const parent = Promise.resolve(baseline) as unknown as ResolvingMetadata;

describe("French C3 page-only SEO metadata", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    fetchSign.mockResolvedValue({ signCode: "C3", routeCode: "C3" } as Awaited<ReturnType<typeof getPublicTrafficSign>>);
    requestLocale.mockResolvedValue("fr");
  });

  it("overrides C3 detail metadata and keeps inherited link, image and robots fields", async () => {
    const override = await generateMetadata({ params: Promise.resolve({ signCode: "C3" }) }, parent);
    const effective = { ...baseline, ...override };
    const title = "Panneau C3 Belgique : accès interdit dans les 2 sens | Rijvia";
    const description = "Panneau C3 du code de la route belge : accès interdit dans les deux sens, sauf si un panneau additionnel autorise votre catégorie ou votre usage.";

    expect(effective.title).toEqual({ absolute: title });
    expect(effective.description).toBe(description);
    expect(description).toHaveLength(145);
    expect(effective.openGraph).toMatchObject({ title, description, url: baseline.openGraph.url, images: baseline.openGraph.images });
    expect(effective.twitter).toMatchObject({ title, description, images: baseline.twitter.images });
    expect(effective.alternates).toEqual(baseline.alternates);
    expect(effective.robots).toEqual(baseline.robots);
  });

  it.each(["en", "nl", "ar"] as const)("does not override %s C3", async (locale) => {
    requestLocale.mockResolvedValue(locale);
    expect(await generateMetadata({ params: Promise.resolve({ signCode: "C3" }) }, parent)).toEqual({});
  });

  it("does not override an unrelated French sign", async () => {
    fetchSign.mockResolvedValue({ signCode: "B1", routeCode: "B1" } as Awaited<ReturnType<typeof getPublicTrafficSign>>);
    expect(await generateMetadata({ params: Promise.resolve({ signCode: "B1" }) }, parent)).toEqual({});
  });
});
