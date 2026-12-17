import {
  GROUP_INFO,
  GROUP_LETTER_ORDER,
  type LangKey,
} from "@/lib/sign-category-data";
import type { TrafficSign, TrafficSignCatalogItem } from "@/lib/types";

export const TRAFFIC_SIGN_GROUP_ORDER = GROUP_LETTER_ORDER;

export const GROUP_STYLES: Record<
  string,
  {
    chip: string;
    soft: string;
    ring: string;
    accent: string;
    cardBorder: string;
  }
> = {
  A: {
    chip: "bg-red-50 text-red-700 border-red-200",
    soft: "bg-red-50/70",
    ring: "ring-red-100/80",
    accent: "bg-red-700",
    cardBorder: "hover:border-red-200",
  },
  B: {
    chip: "bg-amber-50 text-amber-700 border-amber-200",
    soft: "bg-amber-50/70",
    ring: "ring-amber-100/80",
    accent: "bg-amber-700",
    cardBorder: "hover:border-amber-200",
  },
  C: {
    chip: "bg-rose-50 text-rose-700 border-rose-200",
    soft: "bg-rose-50/70",
    ring: "ring-rose-100/80",
    accent: "bg-rose-700",
    cardBorder: "hover:border-rose-200",
  },
  D: {
    chip: "bg-sky-50 text-sky-700 border-sky-200",
    soft: "bg-sky-50/70",
    ring: "ring-sky-100/80",
    accent: "bg-sky-700",
    cardBorder: "hover:border-sky-200",
  },
  E: {
    chip: "bg-blue-50 text-blue-700 border-blue-200",
    soft: "bg-blue-50/70",
    ring: "ring-blue-100/80",
    accent: "bg-blue-700",
    cardBorder: "hover:border-blue-200",
  },
  F: {
    chip: "bg-emerald-50 text-emerald-700 border-emerald-200",
    soft: "bg-emerald-50/70",
    ring: "ring-emerald-100/80",
    accent: "bg-emerald-700",
    cardBorder: "hover:border-emerald-200",
  },
  FM: {
    chip: "bg-orange-50 text-orange-700 border-orange-200",
    soft: "bg-orange-50/70",
    ring: "ring-orange-100/80",
    accent: "bg-orange-700",
    cardBorder: "hover:border-orange-200",
  },
  G: {
    chip: "bg-slate-50 text-slate-700 border-slate-200",
    soft: "bg-slate-50/70",
    ring: "ring-slate-100/80",
    accent: "bg-slate-600",
    cardBorder: "hover:border-slate-200",
  },
  M: {
    chip: "bg-cyan-50 text-cyan-700 border-cyan-200",
    soft: "bg-cyan-50/70",
    ring: "ring-cyan-100/80",
    accent: "bg-cyan-700",
    cardBorder: "hover:border-cyan-200",
  },
  T: {
    chip: "bg-stone-50 text-stone-700 border-stone-200",
    soft: "bg-stone-50/70",
    ring: "ring-stone-100/80",
    accent: "bg-stone-600",
    cardBorder: "hover:border-stone-200",
  },
  Z: {
    chip: "bg-orange-50 text-orange-700 border-orange-200",
    soft: "bg-orange-50/70",
    ring: "ring-orange-100/80",
    accent: "bg-orange-700",
    cardBorder: "hover:border-orange-200",
  },
};

export function getTrafficSignName(
  sign: TrafficSignCatalogItem,
  language: LangKey,
): string {
  const name = {
    nl: sign.nameNl,
    en: sign.nameEn,
    ar: sign.nameAr,
    fr: sign.nameFr,
  }[language];

  const code = sign.signCode.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return name?.replace(new RegExp(`^\\s*${code}\\s*[-\u2013\u2014:]\\s*`, "i"), "").trim() || name;
}

export function getTrafficSignDescription(
  sign: TrafficSignCatalogItem,
  language: LangKey,
): string {
  return {
    nl: sign.descriptionNl,
    en: sign.descriptionEn,
    ar: sign.descriptionAr,
    fr: sign.descriptionFr,
  }[language];
}

export function getTrafficSignSummary(
  sign: TrafficSign,
  language: LangKey,
): string {
  return {
    nl: sign.summaryNl,
    en: sign.summaryEn,
    ar: sign.summaryAr,
    fr: sign.summaryFr,
  }[language];
}

export function getTrafficSignDriverGuidance(
  sign: TrafficSign,
  language: LangKey,
): string {
  return {
    nl: sign.driverGuidanceNl,
    en: sign.driverGuidanceEn,
    ar: sign.driverGuidanceAr,
    fr: sign.driverGuidanceFr,
  }[language];
}

export function getTrafficSignExceptions(
  sign: TrafficSign,
  language: LangKey,
): string[] {
  return {
    nl: sign.exceptionsNl,
    en: sign.exceptionsEn,
    ar: sign.exceptionsAr,
    fr: sign.exceptionsFr,
  }[language];
}

export function getTrafficSignGroup(sign: TrafficSignCatalogItem): string {
  const categoryCode = sign.categoryCode.trim().toUpperCase();
  if (!GROUP_INFO[categoryCode]) {
    throw new Error(`Unsupported traffic-sign categoryCode: ${sign.categoryCode}`);
  }
  return categoryCode;
}

export function getTrafficSignGroupInfo(sign: TrafficSignCatalogItem) {
  const group = getTrafficSignGroup(sign);
  return {
    group,
    info: GROUP_INFO[group],
    style: GROUP_STYLES[group],
  };
}

export function getGroupInfo(group: string) {
  return {
    group,
    info: GROUP_INFO[group] ?? GROUP_INFO.F,
    style: GROUP_STYLES[group] ?? GROUP_STYLES.F,
  };
}
