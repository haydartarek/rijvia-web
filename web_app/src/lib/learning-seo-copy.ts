import type { LessonDetail, TrafficSign } from "@/lib/types";
import type { SiteLocale } from "@/lib/site-copy";
import { GROUP_INFO } from "@/lib/sign-category-data";
import { translateMessage } from "@/lib/messages";
import { getTrafficSignName } from "@/lib/traffic-sign-presentation";

export type LearningIndexSeoCopy = {
  title: string;
  description: string;
  keywords: string[];
  openGraphTitle: string;
  openGraphDescription: string;
  imageAlt: string;
};

type LearningIndexSeoConfig = Pick<
  LearningIndexSeoCopy,
  "keywords" | "imageAlt"
>;

type LocalizedLearningResourceCopy = {
  homeLabel: string;
  indexLabel: string;
  contextLabel: string;
  learningResourceType: string;
  educationalUse: string;
};

const TRAFFIC_SIGNS_COPY: Record<SiteLocale, LearningIndexSeoConfig> = {
  en: {
    keywords: [
      "Belgian traffic signs meanings",
      "traffic signs Belgium",
      "Belgian road signs",
      "Belgian road signs meanings",
      "Belgian traffic signs explained",
    ],
    imageAlt: "Belgian traffic signs and meanings on Rijvia",
  },
  nl: {
    keywords: [
      "verkeersborden België betekenis",
      "Belgische verkeersborden",
      "betekenis verkeersborden",
      "verkeersborden uitleg",
      "Belgische verkeersborden betekenis",
    ],
    imageAlt: "Belgische verkeersborden met betekenis op Rijvia",
  },
  fr: {
    keywords: [
      "panneaux de signalisation Belgique",
      "signification panneaux Belgique",
      "panneaux routiers belges",
      "signification panneaux routiers belges",
      "panneaux Belgique explication",
    ],
    imageAlt: "Panneaux de signalisation belges et leur signification",
  },
  ar: {
    keywords: [
      "العلامات المرورية في بلجيكا",
      "إشارات المرور في بلجيكا",
      "العلامات المرورية في بلجيكا بالعربية",
      "معاني العلامات المرورية البلجيكية",
      "معاني إشارات المرور في بلجيكا",
    ],
    imageAlt: "العلامات المرورية البلجيكية ومعانيها على Rijvia",
  },
};

const LESSONS_COPY: Record<SiteLocale, LearningIndexSeoConfig> = {
  en: {
    keywords: [
      "Belgian driving theory lessons",
      "Belgian road rules",
      "category B theory lessons Belgium",
      "Belgian traffic rules explained",
      "learn Belgian driving theory",
    ],
    imageAlt: "Belgian category B driving theory lessons on Rijvia",
  },
  nl: {
    keywords: [
      "theorie rijbewijs B leren",
      "theorie rijbewijs B België",
      "rijtheorie lessen België",
      "Belgische verkeersregels leren",
      "Belgische rijtheorie",
    ],
    imageAlt: "Belgische rijtheorie voor rijbewijs B op Rijvia",
  },
  fr: {
    keywords: [
      "cours théorie permis B Belgique",
      "théorie permis B Belgique",
      "code de la route belge",
      "règles de circulation belges",
      "apprendre théorie permis B",
    ],
    imageAlt: "Leçons de théorie du permis B belge sur Rijvia",
  },
  ar: {
    keywords: [
      "تعليم السياقة في بلجيكا بالعربية",
      "دروس السياقة النظرية في بلجيكا",
      "قواعد المرور البلجيكية بالعربية",
      "تعلم قانون السير البلجيكي",
      "دروس امتحان السياقة النظري في بلجيكا",
    ],
    imageAlt: "دروس السياقة النظرية البلجيكية على Rijvia",
  },
};

const RESOURCE_COPY: Record<SiteLocale, LocalizedLearningResourceCopy> = {
  en: {
    homeLabel: "Home",
    indexLabel: "Belgian Traffic Signs",
    contextLabel: "Belgian traffic sign",
    learningResourceType: "Traffic sign reference",
    educationalUse: "Study and revision",
  },
  nl: {
    homeLabel: "Startpagina",
    indexLabel: "Belgische verkeersborden",
    contextLabel: "Belgisch verkeersbord",
    learningResourceType: "Naslagwerk voor verkeersborden",
    educationalUse: "Studie en herhaling",
  },
  fr: {
    homeLabel: "Accueil",
    indexLabel: "Panneaux de signalisation belges",
    contextLabel: "Panneau de signalisation belge",
    learningResourceType: "Référence de panneau de signalisation",
    educationalUse: "Étude et révision",
  },
  ar: {
    homeLabel: "الرئيسية",
    indexLabel: "العلامات المرورية البلجيكية",
    contextLabel: "علامة مرورية بلجيكية",
    learningResourceType: "مرجع لعلامة مرورية",
    educationalUse: "الدراسة والمراجعة",
  },
};

const LESSON_RESOURCE_COPY: Record<
  SiteLocale,
  LocalizedLearningResourceCopy
> = {
  en: {
    homeLabel: "Home",
    indexLabel: "Belgian Driving Theory Lessons",
    contextLabel: "Belgian Driving Theory",
    learningResourceType: "Driving theory lesson",
    educationalUse: "Study and revision",
  },
  nl: {
    homeLabel: "Startpagina",
    indexLabel: "Belgische rijtheorielessen",
    contextLabel: "Belgische rijtheorie",
    learningResourceType: "Rijtheorieles",
    educationalUse: "Studie en herhaling",
  },
  fr: {
    homeLabel: "Accueil",
    indexLabel: "Leçons de théorie routière belge",
    contextLabel: "Théorie routière belge",
    learningResourceType: "Leçon de théorie routière",
    educationalUse: "Étude et révision",
  },
  ar: {
    homeLabel: "الرئيسية",
    indexLabel: "دروس السياقة النظرية البلجيكية",
    contextLabel: "قواعد السياقة البلجيكية",
    learningResourceType: "درس في قواعد السياقة",
    educationalUse: "الدراسة والمراجعة",
  },
};

export function getTrafficSignsSeoCopy(
  locale: SiteLocale,
): LearningIndexSeoCopy {
  const config = TRAFFIC_SIGNS_COPY[locale];
  const title = translateMessage(locale, "traffic_signs.page_title");
  const description = translateMessage(locale, "traffic_signs.page_subtitle");

  return {
    ...config,
    title,
    description,
    openGraphTitle: title,
    openGraphDescription: description,
  };
}

export function getLessonsSeoCopy(locale: SiteLocale): LearningIndexSeoCopy {
  const config = LESSONS_COPY[locale];
  const title = translateMessage(locale, "lessons.page_title");
  const description = translateMessage(locale, "lessons.page_subtitle");

  return {
    ...config,
    title,
    description,
    openGraphTitle: title,
    openGraphDescription: description,
  };
}

const MAX_SIGN_TITLE_NAME_LENGTH = 58;

// Official sign names can run past 200 characters. Keep the <title> short enough
// to display; headings and descriptions keep the full name.
export function shortenSignNameForTitle(
  name: string,
  maxLength = MAX_SIGN_TITLE_NAME_LENGTH,
): string {
  if (name.length <= maxLength) return name;
  const cut = name.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  const trimmed = (lastSpace > 0 ? cut.slice(0, lastSpace) : cut).replace(
    /[,;:\s]+$/,
    "",
  );
  return `${trimmed}…`;
}

/**
 * The sign name as used in a <title>. A cut name, or a name another sign also has, would not say
 * which sign the page is about, so those titles also carry the sign code.
 */
export function getSignTitleName(
  sign: TrafficSign,
  locale: SiteLocale,
  catalog: readonly TrafficSign[] = [],
  maxLength?: number,
): string {
  const nameOf = (item: TrafficSign) => getTrafficSignName(item, locale) || item.nameEn || item.signCode;
  const name = nameOf(sign);
  const short = shortenSignNameForTitle(name, maxLength);
  const shared = catalog.some(
    (other) => other.signCode !== sign.signCode && shortenSignNameForTitle(nameOf(other), maxLength) === short,
  );
  return short !== name || shared ? `${short} (${sign.signCode})` : short;
}

export function getLocalizedTrafficSignSeo(
  sign: TrafficSign,
  locale: SiteLocale,
  catalog: readonly TrafficSign[] = [],
) {
  const localized = {
    en: {
      summary: sign.summaryEn,
      description: sign.descriptionEn,
      guidance: sign.driverGuidanceEn,
    },
    nl: {
      summary: sign.summaryNl,
      description: sign.descriptionNl,
      guidance: sign.driverGuidanceNl,
    },
    fr: {
      summary: sign.summaryFr,
      description: sign.descriptionFr,
      guidance: sign.driverGuidanceFr,
    },
    ar: {
      summary: sign.summaryAr,
      description: sign.descriptionAr,
      guidance: sign.driverGuidanceAr,
    },
  }[locale];
  const resource = RESOURCE_COPY[locale];
  const name = getTrafficSignName(sign, locale) || sign.nameEn || sign.signCode;
  const categoryCode = sign.categoryCode?.trim().toUpperCase();
  const category = categoryCode ? GROUP_INFO[categoryCode] : undefined;
  const categoryTitle = category?.title[locale] || resource.contextLabel;
  const baseDescription =
    localized.description ||
    localized.summary ||
    sign.descriptionEn ||
    sign.summaryEn ||
    "";
  const guidance = localized.guidance || sign.driverGuidanceEn || "";
  const description = [baseDescription, guidance].filter(Boolean).join(" ");

  return {
    name,
    categoryTitle,
    description,
    title: `${getSignTitleName(sign, locale, catalog)} | ${categoryTitle} | Rijvia`,
    fallbackDescription: `${resource.contextLabel}: ${name}.`,
    imageAlt: name,
    ...resource,
  };
}

type LessonSearchCopy = Readonly<{
  title: string;
  description: string;
  heading: string;
  paragraphs: readonly string[];
}>;

// Editorial search summaries; lesson content and titles remain in the public catalog.
const LESSON_SEARCH_COPY: Record<string, Partial<Record<SiteLocale, LessonSearchCopy>>> = {
  "les-5": {
    "nl": {
      "title": "Fietspad en voorrang: regels voor fietsers | Rijvia",
      "description": "Leer het verschil tussen een fietspad en fietssuggestiestrook, wie voorrang heeft bij een oversteekplaats en welke regels gelden in een fietszone.",
      "heading": "Fietspad, fietssuggestiestrook en oversteekplaats: wat is het verschil?",
      "paragraphs": [
        "Een fietspad is een voorbehouden deel van de openbare weg buiten de rijbaan. Je herkent het aan de borden D7 of D9 of aan twee evenwijdige onderbroken witte lijnen. Rode of groene verharding alleen volstaat niet. Een fietssuggestiestrook blijft deel van de rijbaan en is geen fietspad.",
        "Een oversteekplaats voor fietsers is afgebakend met twee rijen witte vierkanten of parallellogrammen. Bord A25 waarschuwt ervoor en bord F50 duidt ze aan. Bepaal bij elke examenvraag eerst het wettelijke statuut van de strook en de aanwezige signalisatie, en pas daarna de voorrangsregel toe."
      ]
    },
    "fr": {
      "title": "Piste cyclable et priorité des cyclistes | Rijvia",
      "description": "Découvrez les règles des pistes cyclables, les priorités aux passages pour cyclistes et les bandes cyclables suggérées en Belgique.",
      "heading": "Piste cyclable, bande cyclable suggérée et passage pour cyclistes : quelle différence ?",
      "paragraphs": [
        "Une piste cyclable est une partie réservée de la voie publique, située en dehors de la chaussée. Elle se reconnaît aux panneaux D7 ou D9 ou à deux lignes blanches discontinues parallèles. Une surface rouge ou verte ne suffit pas. Une bande cyclable suggérée reste une partie de la chaussée et n’est pas une piste cyclable.",
        "Un passage pour cyclistes est délimité par deux rangées de carrés ou de parallélogrammes blancs. Le panneau A25 l’annonce et le panneau F50 l’indique. Pour chaque question d’examen, identifiez d’abord le statut légal de la bande et la signalisation présente, puis appliquez la règle de priorité."
      ]
    },
    "en": {
      "title": "Cycle Paths and Cyclist Priority in Belgium | Rijvia",
      "description": "Learn Belgian cycle path rules, cyclist crossing priorities, advisory cycle lanes and cycle zones for your category B driving theory exam.",
      "heading": "Cycle path, advisory cycle lane and cyclist crossing: what is the difference?",
      "paragraphs": [
        "A cycle path is a reserved part of the public road outside the carriageway. You recognise it by signs D7 or D9 or by two parallel broken white lines. Red or green surfacing alone is not enough. An advisory cycle lane remains part of the carriageway and is not a cycle path.",
        "A crossing for cyclists is marked by two rows of white squares or parallelograms. Sign A25 warns of it and sign F50 identifies it. For each exam question, first identify the legal status of the strip and the signs present, then apply the priority rule."
      ]
    },
    "ar": {
      "title": "مسار الدراجات وأولوية عبورها في بلجيكا | Rijvia",
      "description": "تعلم قواعد مسارات الدراجات والفرق بين المسار الإلزامي والممر الإرشادي وأولوية عبور الدراجات استعدادًا لامتحان السياقة النظري في بلجيكا.",
      "heading": "ما الفرق بين مسار الدراجات والممر الإرشادي وممر عبور الدراجات؟",
      "paragraphs": [
        "مسار الدراجات جزء مخصص من الطريق العام يقع خارج الطريق المعدّ لسير المركبات، ويُعرف بالعلامتين D7 أو D9 أو بخطين أبيضين متقطعين متوازيين. لا يكفي اللون الأحمر أو الأخضر وحده. أما الممر الإرشادي للدراجات فيبقى جزءًا من الطريق المعدّ لسير المركبات وليس مسار دراجات.",
        "يُحدَّد ممر عبور الدراجات بصفّين من المربعات أو متوازيات الأضلاع البيضاء، وتنبّه العلامة A25 إليه وتحدّده العلامة F50. عند كل سؤال في الامتحان، حدّد أولًا الوضع القانوني للشريط والعلامات الموجودة، ثم طبّق قاعدة الأولوية."
      ]
    }
  },
  "les-17": {
    "ar": {
      "title": "حالات منع التجاوز في بلجيكا: العلامات والرؤية | Rijvia",
      "description": "تعلّم حالات منع التجاوز في بلجيكا: ضعف الرؤية وعلامات C35 وC39 والخطوط والتقاطعات، مع شرح الشروط والاستثناءات استعدادًا للامتحان النظري.",
      "heading": "ما حالات منع التجاوز في بلجيكا؟",
      "paragraphs": [
        "من حالات منع التجاوز من اليسار عدم القدرة على رؤية المركبات القادمة في الاتجاه المعاكس من مسافة كافية لإتمام المناورة بأمان. لذلك تُقيَّم الرؤية الفعلية عند المنعطفات والمرتفعات، ولا يكفي أن يبدو المسار المقابل خاليًا للحظة.",
        "انتبه أيضًا إلى علامتَي C35 وC39، وإلى الخطوط الأرضية والتقاطعات والمعابر. يختلف نطاق المنع بحسب العلامة ونوع المركبة والموقف؛ اقرأ شروط كل حالة واستثناءاتها في الدرس قبل اختيار الإجابة، ولا تفترض أن جميع حالات التجاوز تخضع للقاعدة نفسها."
      ]
    }
  }
};

export function getLessonSearchCopy(lessonCode: string, locale: string) {
  return LESSON_SEARCH_COPY[lessonCode]?.[locale as SiteLocale];
}

const SEARCH_TITLE_LIMIT = 60;

/**
 * The generic context label is only added while the whole title still fits a search
 * result (about 60 characters); a long lesson title is more useful than the label.
 */
function withContextWhenItFits(title: string, contextLabel: string): string {
  const withContext = `${title} | ${contextLabel} | Rijvia`;
  return [...withContext].length <= SEARCH_TITLE_LIMIT ? withContext : `${title} | Rijvia`;
}

export function getLocalizedLessonSeo(
  lesson: LessonDetail,
  locale: SiteLocale,
) {
  const localized = {
    en: { title: lesson.titleEn, description: lesson.descriptionEn },
    nl: { title: lesson.titleNl, description: lesson.descriptionNl },
    fr: { title: lesson.titleFr, description: lesson.descriptionFr },
    ar: { title: lesson.titleAr, description: lesson.descriptionAr },
  }[locale];
  const resource = LESSON_RESOURCE_COPY[locale];
  const title = localized.title || (locale === "en"
    ? lesson.titleEn || lesson.lessonCode
    : lesson.lessonCode);
  const description = localized.description || (locale === "en"
    ? lesson.descriptionEn
    : "");

  return {
    name: title,
    description,
    title: withContextWhenItFits(title, resource.contextLabel),
    fallbackDescription: `${resource.contextLabel}: ${title}.`,
    imageAlt: `${title} | Rijvia`,
    ...resource,
  };
}

export function getPublishedLessonSeo(
  lesson: LessonDetail,
  locale: SiteLocale,
): { title?: string; description?: string } {
  const localized = lesson.publishedSeo?.[locale];
  const valid = (value: unknown, maximum: number): string | undefined => {
    if (typeof value !== "string") return undefined;
    const text = value.trim();
    if (!text || [...text].length > maximum || /[<>\u0000-\u001F\u007F-\u009F]/u.test(text)) {
      return undefined;
    }
    return text;
  };
  return {
    title: valid(localized?.title, 200),
    description: valid(localized?.description, 600),
  };
}
