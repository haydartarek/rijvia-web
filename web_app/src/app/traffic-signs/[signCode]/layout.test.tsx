import { generateMetadata } from "@/app/traffic-signs/[signCode]/layout";
import { getPublicTrafficSign } from "@/lib/server/public-catalog";
import { DEFAULT_APP_URL } from "@/lib/site-copy";
import { cookies } from "next/headers";

jest.mock("next/headers", () => ({
  cookies: jest.fn(),
}));

jest.mock("@/lib/server/public-catalog", () => ({
  getPublicTrafficSign: jest.fn(),
  getPublicTrafficSigns: jest.fn(),
}));

const mockedGetPublicTrafficSign = jest.mocked(getPublicTrafficSign);
const mockedCookies = jest.mocked(cookies);
const appUrl = process.env.NEXT_PUBLIC_APP_URL || DEFAULT_APP_URL;

describe("traffic sign detail metadata", () => {
  beforeEach(() => {
    mockedCookies.mockResolvedValue({
      get: jest.fn(() => undefined),
    } as never);
  });

  it("uses the sign data for title, canonical, description, and image", async () => {
    mockedGetPublicTrafficSign.mockResolvedValue({
      signCode: "A1a",
      routeCode: "A1a",
      categoryCode: "A",
      nameEn: "Dangerous bend to the left",
      descriptionEn: "Warns of a dangerous bend to the left.",
      summaryEn: "Dangerous bend ahead.",
      imageUrl: "/images/signs/danger signs/A1a.png",
    } as Awaited<ReturnType<typeof getPublicTrafficSign>>);

    const metadata = await generateMetadata({
      params: Promise.resolve({ signCode: "A1a" }),
    });

    expect(metadata.title).toEqual({
      absolute: "Dangerous bend to the left | Danger Signs | Rijvia",
    });
    expect(metadata.alternates?.canonical).toBe(`${appUrl}/traffic-signs/A1a`);
    expect(metadata.description).toBe(
      "Warns of a dangerous bend to the left.",
    );
    expect(metadata.openGraph?.images).toEqual([
      {
        url: `${appUrl}/images/signs/danger%20signs/A1a.png`,
        alt: "Dangerous bend to the left",
      },
    ]);
  });

  it("uses the selected locale without changing the canonical URL", async () => {
    mockedCookies.mockResolvedValue({
      get: jest.fn(() => ({ value: "fr" })),
    } as never);
    mockedGetPublicTrafficSign.mockResolvedValue({
      signCode: "B1",
      routeCode: "B1",
      categoryCode: "B",
      nameEn: "Yield",
      nameFr: "Cédez le passage",
      descriptionEn: "Give way to other road users.",
      descriptionFr: "Cédez le passage aux autres usagers.",
      imageUrl: "/images/signs/B1.png",
    } as Awaited<ReturnType<typeof getPublicTrafficSign>>);

    const metadata = await generateMetadata({
      params: Promise.resolve({ signCode: "B1" }),
    });

    expect(metadata.title).toEqual({
      absolute: "Cédez le passage | Panneaux de priorité | Rijvia",
    });
    expect(metadata.description).toBe(
      "Cédez le passage aux autres usagers.",
    );
    expect(metadata.openGraph?.locale).toBe("fr_BE");
    expect(metadata.alternates?.canonical).toBe(
      `${appUrl}/fr/traffic-signs/B1`,
    );
  });

  it("keeps baseline French C3 metadata for descendant routes", async () => {
    mockedCookies.mockResolvedValue({ get: jest.fn(() => ({ value: "fr" })) } as never);
    mockedGetPublicTrafficSign.mockResolvedValue({
      signCode: "C3", routeCode: "C3", categoryCode: "C",
      nameEn: "No entry in either direction", nameFr: "Accès interdit dans les deux sens",
      descriptionFr: "Description originale", imageUrl: "/images/signs/C3.png",
    } as Awaited<ReturnType<typeof getPublicTrafficSign>>);

    const metadata = await generateMetadata({ params: Promise.resolve({ signCode: "C3" }) });
    const title = "Accès interdit dans les deux sens | Panneaux d'interdiction | Rijvia";
    const description = "Description originale";
    expect(metadata.title).toEqual({ absolute: title });
    expect(metadata.description).toBe(description);
    expect(metadata.openGraph?.title).toBe(title);
    expect(metadata.alternates?.canonical).toBe(`${appUrl}/fr/traffic-signs/C3`);
    expect(metadata.alternates?.languages?.["fr-BE"]).toBe(`${appUrl}/fr/traffic-signs/C3`);
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });

  it.each([
    ["en", "No entry in either direction | Prohibition Signs | Rijvia"],
    ["nl", "Verboden toegang in beide richtingen | Verbodsborden | Rijvia"],
    ["ar", "ممنوع الدخول في الاتجاهين | علامات المنع | Rijvia"],
  ])("preserves %s C3 metadata", async (locale, title) => {
    mockedCookies.mockResolvedValue({ get: jest.fn(() => ({ value: locale })) } as never);
    mockedGetPublicTrafficSign.mockResolvedValue({
      signCode: "C3", routeCode: "C3", categoryCode: "C",
      nameEn: "No entry in either direction", nameNl: "Verboden toegang in beide richtingen",
      nameAr: "ممنوع الدخول في الاتجاهين", descriptionEn: "English C3 description",
      descriptionNl: "Nederlandse C3 beschrijving", descriptionAr: "وصف الإشارة",
      imageUrl: "/images/signs/C3.png",
    } as Awaited<ReturnType<typeof getPublicTrafficSign>>);

    const metadata = await generateMetadata({ params: Promise.resolve({ signCode: "C3" }) });
    expect(metadata.title).toEqual({ absolute: title });
    expect(metadata.description).toBe(locale === "en" ? "English C3 description" : locale === "nl" ? "Nederlandse C3 beschrijving" : "وصف الإشارة");
    expect(metadata.alternates?.canonical).toBe(`${appUrl}${locale === "en" ? "" : `/${locale}`}/traffic-signs/C3`);
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });

  it.each([
    ["nl", "Voorrang verlenen", "Voorrang verlenen | Voorrangsborden | Rijvia", "Nederlandse beschrijving"],
    ["ar", "أعط الأولوية", "أعط الأولوية | علامات الأولوية | Rijvia", "وصف عربي"],
  ])("preserves unrelated %s sign metadata", async (locale, name, title, description) => {
    mockedCookies.mockResolvedValue({ get: jest.fn(() => ({ value: locale })) } as never);
    mockedGetPublicTrafficSign.mockResolvedValue({
      signCode: "B1", routeCode: "B1", categoryCode: "B",
      nameEn: "Give way", nameNl: locale === "nl" ? name : undefined,
      nameAr: locale === "ar" ? name : undefined,
      descriptionEn: "English description", descriptionNl: "Nederlandse beschrijving",
      descriptionAr: "وصف عربي", imageUrl: "/images/signs/B1.png",
    } as Awaited<ReturnType<typeof getPublicTrafficSign>>);

    const metadata = await generateMetadata({ params: Promise.resolve({ signCode: "B1" }) });
    expect(metadata.title).toEqual({ absolute: title });
    expect(metadata.description).toBe(description);
    expect(metadata.alternates?.canonical).toBe(`${appUrl}/${locale}/traffic-signs/B1`);
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });

  it("keeps a sign indexable and self-canonical when it could not be loaded", async () => {
    mockedGetPublicTrafficSign.mockResolvedValue(null);

    const metadata = await generateMetadata({
      params: Promise.resolve({ signCode: "B1" }),
    });

    expect(metadata.robots).toBeUndefined();
    expect(metadata.alternates?.canonical).toBe(`${appUrl}/traffic-signs/B1`);
  });
});
