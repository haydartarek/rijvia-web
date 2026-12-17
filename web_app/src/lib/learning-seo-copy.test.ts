import {
  getLessonsSeoCopy,
  getLessonSearchCopy,
  getLocalizedLessonSeo,
  getLocalizedTrafficSignSeo,
  getTrafficSignsSeoCopy,
  shortenSignNameForTitle,
} from "@/lib/learning-seo-copy";
import type { LessonDetail, TrafficSign } from "@/lib/types";
import { translateMessage } from "@/lib/messages";

const sign = {
  signCode: "B1",
  categoryCode: "B",
  nameEn: "Yield",
  nameNl: "Voorrang verlenen",
  nameFr: "Cédez le passage",
  nameAr: "إفساح الطريق",
  summaryEn: "English summary",
  summaryNl: "Nederlandse samenvatting",
  summaryFr: "Résumé français",
  summaryAr: "ملخص عربي",
  descriptionEn: "English description",
  descriptionNl: "Nederlandse beschrijving",
  descriptionFr: "Description française",
  descriptionAr: "وصف عربي",
  driverGuidanceEn: "English guidance",
  driverGuidanceNl: "Nederlandse richtlijn",
  driverGuidanceFr: "Conseil français",
  driverGuidanceAr: "إرشاد عربي",
} as TrafficSign;

const lesson = {
  lessonCode: "les-19",
  titleEn: "Priority to the Right",
  titleNl: "Voorrang van rechts",
  titleFr: "Priorité de droite",
  titleAr: "الأولوية من اليمين",
  descriptionEn: "English lesson",
  descriptionNl: "Nederlandse les",
  descriptionFr: "Leçon française",
  descriptionAr: "درس عربي",
} as LessonDetail;

describe("learning SEO copy", () => {
  it.each(["en", "nl", "fr", "ar"] as const)(
    "derives index metadata from the same visible messages for %s",
    (locale) => {
      const traffic = getTrafficSignsSeoCopy(locale);
      const lessons = getLessonsSeoCopy(locale);

      expect(traffic.title).toBe(
        translateMessage(locale, "traffic_signs.page_title"),
      );
      expect(traffic.description).toBe(
        translateMessage(locale, "traffic_signs.page_subtitle"),
      );
      expect(traffic.openGraphTitle).toBe(traffic.title);
      expect(traffic.openGraphDescription).toBe(traffic.description);

      expect(lessons.title).toBe(
        translateMessage(locale, "lessons.page_title"),
      );
      expect(lessons.description).toBe(
        translateMessage(locale, "lessons.page_subtitle"),
      );
      expect(lessons.openGraphTitle).toBe(lessons.title);
      expect(lessons.openGraphDescription).toBe(lessons.description);
    },
  );

  it("keeps short sign names unchanged and shortens long ones on a word boundary", () => {
    expect(shortenSignNameForTitle("Cédez le passage")).toBe("Cédez le passage");

    const longName =
      "Interdiction de dépasser par la gauche un attelage ou un véhicule à plus de deux roues, jusqu'au prochain carrefour";
    const short = shortenSignNameForTitle(longName);

    expect(short.length).toBeLessThanOrEqual(59);
    expect(short.endsWith("…")).toBe(true);
    expect(longName.startsWith(short.slice(0, -1))).toBe(true);
    expect(shortenSignNameForTitle(longName, 30).length).toBeLessThanOrEqual(31);
  });

  it("uses a shortened sign name in the title but keeps the full name", () => {
    const longName =
      "Interdiction de dépasser par la gauche un attelage ou un véhicule à plus de deux roues, jusqu'au prochain carrefour";
    const copy = getLocalizedTrafficSignSeo(
      { ...sign, nameFr: longName } as TrafficSign,
      "fr",
    );

    expect(copy.name).toBe(longName);
    expect(copy.title.length).toBeLessThan(longName.length);
    // A cut title no longer says which sign it is, so it carries the code.
    expect(copy.title).toMatch(new RegExp(`… \\(${sign.signCode}\\) \\| .+ \\| Rijvia$`));
  });

  it("puts the code in the title only when another sign has the same name", () => {
    const left = { ...sign, signCode: "D1e", nameEn: "Mandatory left turn" } as TrafficSign;
    const twin = { ...left, signCode: "D1b-links" } as TrafficSign;
    const other = { ...left, signCode: "D10", nameEn: "Shared path" } as TrafficSign;

    expect(getLocalizedTrafficSignSeo(left, "en", [left, twin, other]).title).toMatch(/^Mandatory left turn \(D1e\) \|/);
    expect(getLocalizedTrafficSignSeo(other, "en", [left, twin, other]).title).toMatch(/^Shared path \|/);
    expect(getLocalizedTrafficSignSeo(left, "en", [left, other]).title).toMatch(/^Mandatory left turn \|/);
  });

  it("uses canonical localized sign fields without changing their meaning", () => {
    const copy = getLocalizedTrafficSignSeo(sign, "fr");

    expect(copy.title).toBe("Cédez le passage | Panneaux de priorité | Rijvia");
    expect(copy.description).toBe("Description française Conseil français");
    expect(copy.categoryTitle).toBe("Panneaux de priorité");
    expect(copy.title).not.toContain("B1");
    expect(copy.indexLabel).toBe("Panneaux de signalisation belges");
  });

  it("uses the same public sign-name source and preserves meaningful separators", () => {
    const futureCopy = getLocalizedTrafficSignSeo(
      {
        ...sign,
        signCode: "A53",
        categoryCode: "A",
        nameEn: "A53 - Retractable bollards (from 1 June 2027)",
      } as TrafficSign,
      "en",
    );

    expect(futureCopy.name).toBe(
      "Retractable bollards (from 1 June 2027)",
    );
    expect(futureCopy.title).toBe(
      "Retractable bollards (from 1 June 2027) | Danger Signs | Rijvia",
    );

    const variantCopy = getLocalizedTrafficSignSeo(
      {
        ...sign,
        signCode: "B15a",
        categoryCode: "B",
        nameEn:
          "Priority at the next junction - left oblique side-road variant",
      } as TrafficSign,
      "en",
    );

    expect(variantCopy.name).toBe(
      "Priority at the next junction - left oblique side-road variant",
    );
    expect(variantCopy.title).toBe(
      "Priority at the next junction - left oblique side-road… (B15a) | Priority Signs | Rijvia",
    );
  });

  it("uses governed localized lesson fields", () => {
    const copy = getLocalizedLessonSeo(lesson, "ar");

    expect(copy.name).toBe("الأولوية من اليمين");
    expect(copy.description).toBe("درس عربي");
    expect(copy.title).toContain("قواعد السياقة البلجيكية");
  });
});

describe("lesson search intent summaries", () => {
  it.each([
    ["les-5", "nl", "Fietspad"],
    ["les-5", "fr", "Piste cyclable"],
    ["les-5", "en", "Cycle Paths"],
    ["les-5", "ar", "مسار الدراجات"],
    ["les-17", "ar", "منع التجاوز"],
  ] as const)("uses the selected summary for %s in %s without replacing the catalog name", (lessonCode, locale, query) => {
    const copy = getLocalizedLessonSeo({ ...lesson, lessonCode }, locale);
    const localizedTitle = {
      en: lesson.titleEn,
      nl: lesson.titleNl,
      fr: lesson.titleFr,
      ar: lesson.titleAr,
    }[locale];

    const localizedDescription = {
      en: lesson.descriptionEn,
      nl: lesson.descriptionNl,
      fr: lesson.descriptionFr,
      ar: lesson.descriptionAr,
    }[locale];

    const contextLabel = {
      en: "Belgian Driving Theory",
      nl: "Belgische rijtheorie",
      fr: "Théorie routière belge",
      ar: "قواعد السياقة البلجيكية",
    }[locale];

    expect(copy.title).toBe(
      `${localizedTitle} | ${contextLabel} | Rijvia`,
    );
    expect(copy.description).toBe(localizedDescription);
    expect(
      getLessonSearchCopy(lessonCode, locale)?.title,
    ).toContain(query);
    expect(copy.name).toBe({ en: lesson.titleEn, nl: lesson.titleNl, fr: lesson.titleFr, ar: lesson.titleAr }[locale]);
    expect(getLessonSearchCopy(lessonCode, locale)?.paragraphs.length).toBeGreaterThan(0);
  });

  it("drops the generic context label when the title would not fit a search result", () => {
    const long = { ...lesson, titleEn: "Built-up areas, traffic zones, residential areas, play streets and cycle zones" };
    expect(getLocalizedLessonSeo(long, "en").title).toBe(`${long.titleEn} | Rijvia`);
    const short = { ...lesson, titleEn: "Give way" };
    expect(getLocalizedLessonSeo(short, "en").title).toBe("Give way | Belgian Driving Theory | Rijvia");
  });

  it("has no summary for lessons whose old copy described a different topic", () => {
    // The earlier les-6, les-9 and les-12 summaries covered other lessons (lights, vehicles and mass, motorway).
    // They are removed, so these lessons fall back to their own published CMS text or the generic copy.
    for (const code of ["les-6", "les-9", "les-12"]) {
      for (const locale of ["nl", "fr", "en", "ar"]) {
        expect(getLessonSearchCopy(code, locale)).toBeUndefined();
      }
    }
  });

  it("keeps the existing catalog metadata for other lesson and locale combinations", () => {
    expect(getLessonSearchCopy("les-9", "ar")).toBeUndefined();
    expect(getLessonSearchCopy("missing-lesson", "nl")).toBeUndefined();
    const copy = getLocalizedLessonSeo(
      { ...lesson, lessonCode: "les-9" },
      "ar",
    );

    expect(copy.description).toBe("درس عربي");
    expect(copy.title).toBe(
      "الأولوية من اليمين | قواعد السياقة البلجيكية | Rijvia",
    );
  });
});
