import LegacyLessonPage from "@/app/lessons/[lessonId]/[pageNumber]/page";
import { permanentRedirect, notFound } from "next/navigation";
jest.mock("next/navigation", () => ({
  permanentRedirect: jest.fn(() => { throw new Error("redirect"); }),
  notFound: jest.fn(() => { throw new Error("not-found"); }),
}));
import { generateMetadata } from "@/app/lessons/[lessonId]/layout";
import { getPublicLesson } from "@/lib/server/public-catalog";
import { DEFAULT_APP_URL } from "@/lib/site-copy";
import { cookies } from "next/headers";

jest.mock("next/headers", () => ({
  cookies: jest.fn(),
}));

jest.mock("@/lib/server/public-catalog", () => ({
  getPublicLesson: jest.fn(),
}));

const mockedGetPublicLesson = jest.mocked(getPublicLesson);
const mockedCookies = jest.mocked(cookies);
const appUrl = process.env.NEXT_PUBLIC_APP_URL || DEFAULT_APP_URL;

describe("lesson detail metadata", () => {
  beforeEach(() => {
    mockedCookies.mockResolvedValue({
      get: jest.fn(() => undefined),
    } as never);
  });

  it("uses lesson data for a unique canonical page", async () => {
    mockedGetPublicLesson.mockResolvedValue({
      lessonCode: "les-0",
      titleEn: "Road users and public roads",
      descriptionEn: "Learn the core rules that apply to road users in Belgium.",
    } as Awaited<ReturnType<typeof getPublicLesson>>);

    const metadata = await generateMetadata({
      params: Promise.resolve({ lessonId: "les-0" }),
    });

    expect(metadata.alternates?.canonical).toBe(`${appUrl}/lessons/les-0`);
    expect(metadata.title).toEqual({
      absolute:
        "Road users and public roads | Rijvia",
    });
    expect(metadata.robots).toEqual({ index: true, follow: true });
  });

  it("uses the Arabic lesson fields for Arabic metadata", async () => {
    mockedCookies.mockResolvedValue({
      get: jest.fn(() => ({ value: "ar" })),
    } as never);
    mockedGetPublicLesson.mockResolvedValue({
      lessonCode: "les-19",
      titleEn: "Priority to the Right",
      titleAr: "الأولوية من اليمين",
      descriptionEn: "English lesson description.",
      descriptionAr: "شرح قاعدة الأولوية من اليمين.",
    } as Awaited<ReturnType<typeof getPublicLesson>>);

    const metadata = await generateMetadata({
      params: Promise.resolve({ lessonId: "les-19" }),
    });

    expect(metadata.title).toEqual({
      absolute:
        "الأولوية من اليمين | قواعد السياقة البلجيكية | Rijvia",
    });
    expect(metadata.description).toBe("شرح قاعدة الأولوية من اليمين.");
    expect(metadata.openGraph?.locale).toBe("ar_BE");
    expect(metadata.alternates?.canonical).toBe(
      `${appUrl}/ar/lessons/les-19`,
    );
    expect(metadata.alternates?.languages?.["x-default"]).toBe(
      `${appUrl}/lessons/les-19`,
    );
  });

  test.each([
    ["en", "Approved English SEO", "Approved English description. ".repeat(8).trim()],
    ["nl", "Goedgekeurde Nederlandse SEO", "Goedgekeurde Nederlandse beschrijving."],
    ["fr", "SEO français approuvé", "Description française approuvée."],
    ["ar", "عنوان عربي معتمد", "وصف عربي معتمد."],
  ])("uses published %s SEO for all social and canonical metadata", async (locale, title, description) => {
    mockedCookies.mockResolvedValue({
      get: jest.fn(() => ({ value: locale })),
    } as never);
    mockedGetPublicLesson.mockResolvedValue({
      lessonCode: "les-25",
      titleEn: "Content title",
      descriptionEn: "Content description",
      publishedSeo: { [locale]: { title, description } },
    } as Awaited<ReturnType<typeof getPublicLesson>>);

    const metadata = await generateMetadata({
      params: Promise.resolve({ lessonId: "les-25" }),
    });
    const path = `${locale === "en" ? "" : `/${locale}`}/lessons/les-25`;
    expect(metadata.title).toEqual({ absolute: `${title} | Rijvia` });
    expect(metadata.description).toBe(description);
    expect(metadata.alternates?.canonical).toBe(`${appUrl}${path}`);
    expect(metadata.alternates?.languages?.["x-default"]).toBe(`${appUrl}/lessons/les-25`);
    expect(metadata.openGraph?.title).toBe(`${title} | Rijvia`);
    expect(metadata.openGraph?.description).toBe(description);
    expect(metadata.twitter?.title).toBe(`${title} | Rijvia`);
    expect(metadata.twitter?.description).toBe(description);
  });

  it("falls back for each field without replacing the approved Dutch description", async () => {
    mockedCookies.mockResolvedValue({
      get: jest.fn(() => ({ value: "nl" })),
    } as never);
    mockedGetPublicLesson.mockResolvedValue({
      lessonCode: "les-25",
      publishedSeo: { nl: { title: "Gepubliceerde SEO-titel" } },
    } as Awaited<ReturnType<typeof getPublicLesson>>);

    const metadata = await generateMetadata({
      params: Promise.resolve({ lessonId: "les-25" }),
    });
    expect(metadata.title).toEqual({ absolute: "Gepubliceerde SEO-titel | Rijvia" });
    expect(metadata.description).toBe(
      "Wat is het verschil tussen stilstaan en parkeren in België? Leer waar parkeren verboden is en waar je je voertuig wel mag opstellen.",
    );
  });

  it("rejects invalid Arabic SEO without using English lesson text", async () => {
    mockedCookies.mockResolvedValue({
      get: jest.fn(() => ({ value: "ar" })),
    } as never);
    mockedGetPublicLesson.mockResolvedValue({
      lessonCode: "les-29",
      titleEn: "English lesson title",
      descriptionEn: "English lesson description",
      publishedSeo: { ar: { title: "<b>invalid</b>", description: "" } },
    } as Awaited<ReturnType<typeof getPublicLesson>>);

    const metadata = await generateMetadata({
      params: Promise.resolve({ lessonId: "les-29" }),
    });
    expect(metadata.title).toEqual({ absolute: "les-29 | قواعد السياقة البلجيكية | Rijvia" });
    expect(metadata.description).toBe("قواعد السياقة البلجيكية: les-29.");
    expect(metadata.description).not.toContain("English");
    expect(metadata.alternates?.canonical).toBe(`${appUrl}/ar/lessons/les-29`);
    expect(metadata.alternates?.languages?.["x-default"]).toBe(`${appUrl}/lessons/les-29`);
  });

  test.each([
    ["nl", "Belgische rijtheorie"],
    ["fr", "Théorie routière belge"],
  ])("uses the %s generic fallback when localized lesson content is missing", async (locale, contextLabel) => {
    mockedCookies.mockResolvedValue({
      get: jest.fn(() => ({ value: locale })),
    } as never);
    mockedGetPublicLesson.mockResolvedValue({
      lessonCode: "les-29",
      titleEn: "English lesson title",
      descriptionEn: "English lesson description",
    } as Awaited<ReturnType<typeof getPublicLesson>>);

    const metadata = await generateMetadata({
      params: Promise.resolve({ lessonId: "les-29" }),
    });
    expect(metadata.title).toEqual({ absolute: `les-29 | ${contextLabel} | Rijvia` });
    expect(metadata.description).toBe(`${contextLabel}: les-29.`);
    expect(metadata.openGraph?.description).toBe(`${contextLabel}: les-29.`);
    expect(metadata.twitter?.description).toBe(`${contextLabel}: les-29.`);
    expect(metadata.alternates?.canonical).toBe(`${appUrl}/${locale}/lessons/les-29`);
    expect(metadata.alternates?.languages?.[locale === "nl" ? "nl-BE" : "fr-BE"]).toBe(`${appUrl}/${locale}/lessons/les-29`);
    expect(metadata.alternates?.languages?.["x-default"]).toBe(`${appUrl}/lessons/les-29`);
  });

  it("keeps a lesson indexable and self-canonical when it could not be loaded", async () => {
    mockedGetPublicLesson.mockResolvedValue(null);

    const metadata = await generateMetadata({
      params: Promise.resolve({ lessonId: "les-1" }),
    });

    expect(metadata.robots).toBeUndefined();
    expect(metadata.alternates?.canonical).toBe(`${appUrl}/lessons/les-1`);
  });
});

describe("retired lesson page URLs", () => {
  test.each(["en", "ar", "nl", "fr"])("redirects every numbered page to its %s lesson", async (locale) => {
    mockedCookies.mockResolvedValue({ get: jest.fn(() => ({ value: locale })) } as never);
    mockedGetPublicLesson.mockResolvedValue({ lessonCode: "les-19" } as Awaited<ReturnType<typeof getPublicLesson>>);
    for (const pageNumber of ["1", "2", "8"]) {
      await expect(LegacyLessonPage({ params: Promise.resolve({ lessonId: "les-19", pageNumber }) }))
        .rejects.toThrow("redirect");
      expect(permanentRedirect).toHaveBeenLastCalledWith(`${locale === "en" ? "" : "/" + locale}/lessons/les-19`);
    }
  });
  test.each(["0", "-1", "2.5", "wrong"])("rejects invalid page number %s", async (pageNumber) => {
    await expect(LegacyLessonPage({ params: Promise.resolve({ lessonId: "les-19", pageNumber }) }))
      .rejects.toThrow("not-found");
    expect(notFound).toHaveBeenCalled();
  });
});
