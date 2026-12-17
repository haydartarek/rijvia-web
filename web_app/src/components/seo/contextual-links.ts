import type { InlineLinkMatch } from "@/components/seo/inline-link-text";
import {
  lessonSignRules,
  signLessonRules,
  type InlineLinkLanguage,
} from "@/components/seo/inline-link-rules";

/**
 * Contextual internal links. A link only wraps words that are already in the text:
 * no text is added, and a phrase that disappears from the content simply stops linking.
 */
type Localized<T> = Readonly<Record<InlineLinkLanguage, T>>;

export type ContextualTopic = {
  href: string | Localized<string>;
  phrases: Localized<readonly string[]>;
  /** For a phrase that is everywhere: the only lessons that may link it. Articles always may; signs never. */
  onlyLessons?: readonly string[];
};

const topic = (
  href: ContextualTopic["href"],
  nl: string[],
  fr: string[],
  en: string[],
  ar: string[],
): ContextualTopic => ({ href, phrases: { nl, fr, en, ar } });

const article = (nl: string, fr: string, en: string, ar: string): Localized<string> => ({
  nl: `/blog/${nl}`,
  fr: `/blog/${fr}`,
  en: `/blog/${en}`,
  ar: `/blog/${ar}`,
});

// The one article that another language links to by its Arabic address.
const theoryTestArticle = article("theoretisch-rijexamen-in-belgie", "examen-theorique-de-conduite-en-belgique", "theory-driving-test-in-belgium", "امتحان-السياقة-النظري-في-بلجيكا");

// Order is priority: specific terms first, broad hub terms last.
export const contextualTopics: readonly ContextualTopic[] = [
  // A sign's full official name, where a text uses it without the sign code.
  topic("/traffic-signs/A1a",
    ["gevaarlijke bocht naar links"], ["virage dangereux à gauche"], ["dangerous bend to the left"], ["منعطف خطير إلى اليسار"]),
  topic("/traffic-signs/A1b",
    ["gevaarlijke bocht naar rechts"], ["virage dangereux à droite"], ["dangerous bend to the right"], ["منعطف خطير إلى اليمين"]),
  topic("/traffic-signs/F113",
    ["einde van een fietszone"], ["fin d'une zone cyclable"], ["end of a cycle zone"], ["نهاية منطقة الدراجات"]),
  topic("/traffic-signs/F11",
    ["einde autoweg"], ["fin de route pour automobiles"], ["end of expressway"], ["نهاية الطريق المخصص للمركبات"]),
  topic("/traffic-signs/F9",
    ["autoweg", "autowegen"], ["route pour automobiles"], ["expressway", "expressways"], ["طريق مخصص للمركبات"]),
  topic("/traffic-signs/F81",
    ["voorwegwijzer die een uitwijking aankondigt"], [], [], []),
  topic("/lessons/les-14#section-4",
    ["stopafstand"], ["distance d'arrêt"], ["stopping distance"], ["مسافة التوقف"]),
  topic("/lessons/les-14#section-3",
    ["remafstand"], ["distance de freinage"], ["braking distance"], ["مسافة الفرملة"]),
  topic("/lessons/les-14#section-2",
    ["reactietijd", "reactieafstand"], ["temps de réaction", "distance de réaction"], ["reaction time", "reaction distance"], ["زمن رد الفعل", "مسافة رد الفعل"]),
  topic("/lessons/les-14#section-1",
    ["veilige volgafstand", "volgafstand", "veiligheidsafstand"], ["distance de sécurité"], ["safe following distance", "following distance"], ["مسافة الأمان"]),
  topic("/lessons/les-21#section-1",
    ["voorrang van rechts"], ["priorité de droite"], ["priority from the right", "priority to the right"], ["الأولوية للقادم من اليمين", "أولوية اليمين", "الأولوية من اليمين"]),
  topic("/lessons/les-20#section-7",
    ["rotonde", "rotondes"], ["rond-point", "ronds-points"], ["roundabout", "roundabouts"], ["الدوار", "الدوارات", "دوار"]),
  topic("/lessons/les-20#section-1",
    ["voorrangsweg"], ["route prioritaire"], ["priority road"], ["طريق الأولوية", "طريق أولوية"]),
  topic("/lessons/les-16#section-6",
    ["rechts inhalen"], ["dépasser par la droite", "dépassement par la droite"], ["overtake on the right", "overtaking on the right"], ["التجاوز من اليمين", "التجاوز من جهة اليمين"]),
  topic("/lessons/les-17#section-2",
    ["inhaalverbod"], ["interdiction de dépasser"], ["overtaking prohibition", "no-overtaking"], ["منع التجاوز"]),
  topic("/lessons/les-19#section-1",
    ["verkeerslichten"], ["feux de signalisation", "feux de circulation"], ["traffic lights"], ["الإشارات الضوئية", "الإشارة الضوئية", "إشارات المرور الضوئية"]),
  topic("/lessons/les-18#section-6",
    ["prioritaire voertuigen", "prioritair voertuig"], ["véhicules prioritaires", "véhicule prioritaire"], ["priority vehicles", "priority vehicle"], ["مركبات الطوارئ", "مركبة الطوارئ", "مركبات الأولوية"]),
  topic("/lessons/les-18#section-1",
    ["bevoegde personen", "bevoegde persoon"], ["agent qualifié", "agents qualifiés", "personnes qualifiées"], ["authorised persons", "authorised person"], ["الأشخاص المخولين", "شخص مخول"]),
  topic("/lessons/les-4#section-2",
    ["ritsen"], ["principe de la tirette", "la tirette"], ["zipper merging", "zipper merge", "merge in turn", "merging in turn"], ["الاندماج بالتناوب"]),
  topic("/lessons/les-4#section-3",
    ["busstrook"], ["bande bus", "bande réservée aux bus"], ["bus lane"], ["مسار الحافلات"]),
  topic("/lessons/les-5#section-2",
    ["fietssuggestiestrook"], ["bande cyclable suggérée"], ["advisory cycle lane"], ["الممر الإرشادي للدراجات"]),
  topic("/lessons/les-5#section-1",
    ["fietspad", "fietspaden"], ["piste cyclable", "pistes cyclables"], ["cycle path", "cycle paths"], ["مسار الدراجات", "مسارات الدراجات"]),
  topic("/lessons/les-6#section-2",
    ["pechstrook"], ["bande d'arrêt d'urgence"], ["emergency lane", "hard shoulder"], ["ممر الطوارئ", "مسار الطوارئ"]),
  topic("/lessons/les-6#section-1",
    ["autosnelweg", "autosnelwegen", "snelweg"], ["autoroute", "autoroutes"], ["motorway", "motorways"], ["الطريق السريع", "الطرق السريعة", "طريق سريع"]),
  topic("/lessons/les-7#section-3",
    ["woonerf"], ["zone résidentielle"], ["residential area", "residential areas"], ["منطقة المعيشة المشتركة"]),
  topic("/lessons/les-7#section-4",
    ["speelstraat"], ["rue réservée au jeu"], ["play street", "play streets"], ["شارع اللعب"]),
  topic("/lessons/les-7#section-5",
    ["fietszone", "fietsstraat"], ["zone cyclable", "rue cyclable"], ["cycle zone", "cycle street"], ["منطقة الدراجات", "شارع الدراجات"]),
  topic("/lessons/les-7#section-6",
    ["schoolstraat"], ["rue scolaire"], ["school street"], ["شارع المدرسة"]),
  topic("/lessons/les-13#section-4",
    ["zone 30"], ["zone 30"], ["zone 30", "30 zone"], ["المنطقة 30", "منطقة 30"]),
  topic("/lessons/les-7#section-1",
    ["bebouwde kom"], ["agglomération"], ["built-up area", "built-up areas"], ["المنطقة السكنية"]),
  topic("/lessons/les-8#section-6",
    ["voetgangerszone"], ["zone piétonne"], ["pedestrian zone"], ["منطقة المشاة"]),
  topic("/lessons/les-8#section-3",
    ["zebrapad", "zebrapaden", "oversteekplaats voor voetgangers"], ["passage pour piétons", "passages pour piétons"], ["pedestrian crossing", "pedestrian crossings", "zebra crossing"], ["ممر المشاة", "ممر للمشاة", "ممر عبور المشاة", "خط عبور المشاة"]),
  topic("/lessons/les-9#section-6",
    ["maximaal toegelaten massa"], ["masse maximale autorisée"], ["maximum authorised mass"], ["الكتلة القصوى المسموح بها"]),
  topic("/lessons/les-2#section-2",
    ["voorlopig rijbewijs"], ["permis provisoire", "permis de conduire provisoire"], ["provisional licence", "provisional driving licence"], ["رخصة القيادة المؤقتة", "الرخصة المؤقتة", "رخصة مؤقتة"]),
  topic("/lessons/les-11#section-3",
    ["veiligheidsgordel", "veiligheidsgordels"], ["ceinture de sécurité", "ceintures de sécurité"], ["seat belt", "seat belts"], ["حزام الأمان", "أحزمة الأمان"]),
  topic("/lessons/les-11#section-5",
    ["dode hoek"], ["angle mort", "angles morts"], ["blind spot", "blind spots"], ["النقطة العمياء", "النقاط العمياء"]),
  topic("/lessons/les-12#section-2",
    ["dimlichten", "grootlichten"], ["feux de croisement", "feux de route"], ["dipped beam", "main beam"], ["الضوء المنخفض", "الضوء العالي"]),
  topic("/lessons/les-12#section-3",
    ["mistlichten"], ["feux de brouillard"], ["fog lights", "fog light"], ["أضواء الضباب", "مصابيح الضباب"]),
  topic("/lessons/les-27#section-1",
    ["blauwe zone"], ["zone bleue"], ["blue zone"], ["المنطقة الزرقاء"]),
  topic("/lessons/les-27#section-2",
    ["parkeerschijf"], ["disque de stationnement"], ["parking disc"], ["قرص الوقوف", "قرص التوقف"]),
  topic("/lessons/les-26#section-1",
    ["parkeerverbod"], ["interdiction de stationner", "stationnement interdit"], ["parking prohibition", "no parking"], ["منع الوقوف", "حظر الوقوف", "حظر الركن"]),
  topic("/lessons/les-25#section-1",
    ["stilstaan en parkeren"], ["arrêt et stationnement", "l'arrêt et le stationnement"], ["stopping and parking"], ["التوقف والوقوف"]),
  topic("/lessons/les-28#section-3",
    ["ademtest", "ademanalyse"], ["test de l'haleine", "analyse de l'haleine"], ["breath test", "breath analysis"], ["اختبار النفس", "تحليل النفس"]),
  topic("/lessons/les-29#section-2",
    ["gevarendriehoek"], ["triangle de danger"], ["warning triangle"], ["مثلث التحذير", "المثلث التحذيري"]),
  topic("/lessons/les-30#section-7",
    ["lage-emissiezone", "lage-emissiezones"], ["zone de basses émissions", "zones de basses émissions"], ["low-emission zone", "low emission zone"], ["منطقة الانبعاثات المنخفضة", "مناطق الانبعاثات المنخفضة"]),
  topic("/lessons/les-31#section-7",
    ["aquaplaning"], ["aquaplaning"], ["aquaplaning"], ["الانزلاق المائي"]),
  topic("/lessons/les-31#section-1",
    ["bandenspanning"], ["pression des pneus"], ["tyre pressure"], ["ضغط الإطارات"]),
  topic("/lessons/les-24#section-1",
    ["verplichte rijrichting", "verkeersbord D1", "D1-bord"], ["direction obligatoire", "obligation de suivre la direction", "signal D1", "panneau D1"], ["mandatory direction", "compulsory direction", "D1 sign", "sign D1"], ["الاتجاه الإجباري", "اتجاه إجباري", "اتجاه السير الإجباري", "علامة D1"]),
  topic("/lessons/les-3#section-3",
    ["middenrijbaan", "zijdelingse strook"], ["chaussée à voie centrale", "bande latérale"], ["central carriageway", "lateral strip"], ["middenrijbaan", "zijdelingse strook"]),
  topic("/lessons/les-24#section-5",
    ["eenrichtingsweg", "eenrichtingsverkeer"], ["sens unique"], ["one-way road", "one-way street", "one-way traffic"], ["باتجاه واحد"]),
  topic("/lessons/les-23",
    ["verboden toegang"], ["accès interdit"], ["no entry", "access prohibited"], ["منع الدخول", "ممنوع الدخول"]),
  topic(article("slaagscore-theoretisch-rijexamen-belgie", "score-de-reussite-examen-theorique-belgique", "theory-driving-test-pass-mark-belgium", "نقطة-النجاح-في-امتحان-السياقة-النظري-بلجيكا"),
    ["slaagscore", "41 op 50", "41 van de 50", "41/50"], ["score de réussite", "41 sur 50", "41/50"], ["pass mark", "41 out of 50", "41/50"], ["نقطة النجاح", "41 من 50", "41 من أصل 50", "41/50"]),
  topic(article("hoeveel-vragen-theorie-examen-rijbewijs-b-belgie", "nombre-de-questions-examen-theorique-en-belgique", "how-many-questions-are-in-the-driving-theory-test-in-belgium", "كم-عدد-اسيلة-امتحان-السياقة-النظري-في-بلجيكا"),
    ["50 meerkeuzevragen", "hoeveel vragen"], ["50 questions à choix multiple", "combien de questions"], ["50 multiple-choice questions", "how many questions"], ["50 سؤالًا", "50 سؤال", "عدد أسئلة الامتحان"]),
  topic(article("twee-keer-niet-slagen-theorie-examen-belgie", "deux-echecs-examen-theorique-belgique", "failing-the-theory-driving-test-twice-in-belgium", "الرسوب-مرتين-في-امتحان-السياقة-النظري-بلجيكا"),
    ["twee keer niet slaagt", "twee keer niet geslaagd", "twee keer gezakt"], ["échoué deux fois", "deux échecs"], ["fail twice", "failed twice", "two failed attempts"], ["الرسوب مرتين", "رسبت مرتين"]),
  topic(article("zware-fouten-theoretisch-rijexamen", "fautes-graves-examen-theorique", "serious-errors-in-the-theory-driving-test", "الاخطاء-الخطيرة-في-امتحان-السياقة-النظري"),
    ["zware fout", "zware fouten"], ["faute grave", "fautes graves"], ["serious error", "serious errors", "serious mistake", "serious mistakes"], ["خطأ خطير", "الأخطاء الخطيرة", "أخطاء خطيرة"]),
  topic("/traffic-signs/F1b",
    ["begin van een bebouwde kom"], ["début d'une agglomération"], ["start of a built-up area"], ["بداية المنطقة السكنية"]),
  topic("/traffic-signs/F3b",
    ["einde van een bebouwde kom"], ["fin d'une agglomération"], ["end of a built-up area"], ["نهاية المنطقة السكنية"]),
  topic("/exam",
    ["proefexamen", "proefexamens", "oefenexamen"], ["examen blanc", "examens blancs"], ["mock exam", "mock exams", "practice exam"], ["امتحان تجريبي", "الامتحان التجريبي", "اختبار تجريبي", "امتحانات تجريبية"]),
  topic("/practice",
    ["oefenvragen"], ["questions d'entraînement", "questions d'exercice"], ["practice questions"], ["أسئلة التدريب", "أسئلة تدريبية"]),
  topic(article("afspraak-theorie-examen-boeken-belgie", "prendre-rendez-vous-examen-theorique-belgique", "book-theory-driving-test-belgium", "حجز-موعد-امتحان-السياقة-النظري-بلجيكا"),
    ["zelf een afspraak", "een afspraak boeken"], ["prenez vous-même rendez-vous", "prendre rendez-vous"], ["book an appointment", "book a theory test appointment"], ["فتحجز الموعد", "حجز موعد"]),
  topic(article("documenten-theoretisch-rijexamen-belgie", "documents-examen-theorique-permis-belgique", "theory-driving-test-documents-belgium", "وثايق-امتحان-السياقة-النظري-بلجيكا"),
    ["identiteitskaart mee", "identiteitskaart meenemen"], ["apportez votre carte d’identité"], ["bring your identity card"], ["بطاقة الهوية"]),
  topic(article("theoretisch-rijexamen-in-het-arabisch-in-belgie", "examen-theorique-permis-en-arabe-en-belgique", "theory-driving-test-in-arabic-in-belgium", "امتحان-السياقة-النظري-بالعربية-في-بلجيكا"),
    ["Arabisch is geen keuze", "in het Arabisch"], ["l’arabe n’est pas disponible", "en arabe"], ["Arabic is not an option", "in Arabic"], ["اللغة العربية", "باللغة العربية"]),
  topic(article("rijbewijs-halen-in-belgie", "obtenir-le-permis-de-conduire-en-belgique", "getting-a-driving-licence-in-belgium", "الحصول-على-رخصة-السياقة-في-بلجيكا"),
    ["rijbewijs B halen", "rijbewijs halen"], ["pour obtenir le permis B", "obtenir le permis de conduire"], ["obtain a Category B licence", "get a driving licence", "getting a driving licence"], ["للحصول على رخصة القيادة", "الحصول على رخصة القيادة"]),
  { ...topic(theoryTestArticle,
    ["theorie-examen", "theoretisch examen", "theoretisch rijexamen"], ["examen théorique"], ["theory test", "theory exam"], ["امتحان السياقة النظري", "الامتحان النظري"]),
    onlyLessons: ["les-0", "les-2"] },
  topic("/traffic-signs",
    ["verkeersborden"], ["panneaux de signalisation", "panneaux routiers"], ["traffic signs", "road signs"], ["إشارات المرور", "علامات المرور", "الإشارات المرورية", "العلامات المرورية", "لوحات المرور"]),
];

// Codes that mean something else in that lesson: licence categories and fuel labels.
const AMBIGUOUS_CODES: Readonly<Record<string, readonly string[]>> = {
  "les-1": ["A1", "A2", "B1", "C1", "D1"],
  "les-2": ["A1", "A2", "B1", "C1", "D1"],
  "les-9": ["A1", "A2", "B1", "C1", "D1"],
  "les-10": ["A1", "A2", "B1", "C1", "D1"],
  "les-30": ["B7", "E5", "E7"],
};
// In these lessons "light signals" means the car's own lamps, not the traffic lights lesson.
const AMBIGUOUS_TARGETS: Readonly<Record<string, readonly string[]>> = {
  "les-11": ["/lessons/les-19#section-1"],
  "les-12": ["/lessons/les-19#section-1"],
};
// "the theory test page on the official website": the words cite someone else's page,
// so a Rijvia link on them would look like that official source.
const namesAnotherPage = (text: string, start: number, end: number) =>
  /(?:\bpage\b|\bpagina\b|صفحة)[^.:!?،؛]{0,30}$/i.test(text.slice(0, start)) || /^\s+(?:page|pagina)\b/i.test(text.slice(end));
// Arabic "الإشارات الضوئية الأربعة" are the hazard warning lights.
const HAZARD_LIGHTS = /^\s*الأربعة/u;
const LICENCE_PREFIX = /(categorie|category|catégorie|rijbewijs|licen[cs]e|permis|الفئة|فئة)\s*$/iu;
const WORD = /[\p{L}\p{N}\p{M}]/u;

export function findPhrase(
  text: string,
  phrase: string,
  { code = false }: { code?: boolean } = {},
): { start: number; end: number } | null {
  const normalise = (value: string) => (code ? value : value.toLowerCase()).replace(/’/g, "'");
  const haystack = normalise(text);
  const needle = normalise(phrase);
  for (let start = haystack.indexOf(needle); start !== -1; start = haystack.indexOf(needle, start + 1)) {
    const end = start + needle.length;
    const before = text.charAt(start - 1);
    const after = text.charAt(end);
    if (WORD.test(before) || WORD.test(after) || HAZARD_LIGHTS.test(text.slice(end)) || namesAnotherPage(text, start, end)) continue;
    if (code) {
      if (/[-/]/.test(before) || /[-/]/.test(after) || (after === "." && /\d/.test(text.charAt(end + 1)))) continue;
      if (LICENCE_PREFIX.test(text.slice(0, start))) continue;
    }
    return { start, end };
  }
  return null;
}

const pathOf = (href: string) => href.split("#")[0];

export type PlanOptions = {
  /** Text blocks in reading order: paragraphs or list items. */
  blocks: readonly string[];
  language: string;
  /** Page being rendered, without locale prefix, so it never links to itself. */
  selfPath: string;
  /** Targets already linked on this page or lesson; updated in place. */
  used?: Set<string>;
  /** Highest number of topic links; sign codes named in the text are not limited. */
  limit?: number;
  signCodes?: readonly string[];
  /** Public lesson codes; a lesson outside this list is never linked. */
  lessonCodes?: readonly string[];
  /** Curated links that are already placed, per block. */
  pinned?: readonly (readonly InlineLinkMatch[])[];
};

const lessonOf = (href: string) => /^\/lessons\/([^/#?]+)/.exec(href)?.[1];

/** Chooses, for every block, which existing words become links. Each target is linked once. */
export function planContextualLinks({
  blocks,
  language,
  selfPath,
  used = new Set<string>(),
  limit = 4,
  signCodes = [],
  lessonCodes,
  pinned = [],
}: PlanOptions): InlineLinkMatch[][] {
  const lang = language.toLowerCase() as InlineLinkLanguage;
  const planned: InlineLinkMatch[][] = blocks.map((_, index) => [...(pinned[index] ?? [])]);
  const lesson = lessonOf(selfPath) ?? "";

  const place = (href: string, phrases: readonly string[], code: boolean): boolean => {
    const target = lessonOf(href);
    if (used.has(href) || pathOf(href) === selfPath) return false;
    if (target && lessonCodes && !lessonCodes.includes(target)) return false;
    for (let index = 0; index < blocks.length; index += 1) {
      if (!code && planned[index].length >= 3) continue;
      // The earliest of the phrases in the first block that still has room for it.
      const match = phrases
        .map((phrase) => findPhrase(blocks[index], phrase, { code }))
        .filter((found): found is { start: number; end: number } => found !== null)
        .filter((found) => planned[index].every((link) => found.end <= link.start || found.start >= link.end))
        .sort((a, b) => a.start - b.start)[0];
      if (!match) continue;
      planned[index].push({ ...match, href });
      used.add(href);
      return true;
    }
    return false;
  };

  const ambiguous = AMBIGUOUS_CODES[lesson] ?? [];
  for (const code of signCodes) {
    if (!ambiguous.includes(code)) place(`/traffic-signs/${code}`, [code], true);
  }

  let topics = 0;
  for (const entry of contextualTopics) {
    if (topics >= limit) break;
    const href = typeof entry.href === "string" ? entry.href : entry.href[lang];
    const phrases = entry.phrases[lang];
    if (!href || !phrases || AMBIGUOUS_TARGETS[lesson]?.includes(href)) continue;
    if (entry.onlyLessons && !selfPath.startsWith("/blog/") && !entry.onlyLessons.includes(lesson)) continue;
    if (place(href, phrases, false)) topics += 1;
  }

  return planned;
}

export type LessonParagraph = { bullet: boolean; lines: string[] };

/** The paragraphs and list items of a published lesson page, as the lesson screen shows them. */
export function splitLessonContent(content: string): LessonParagraph[] {
  return content
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) =>
      /^[•\-*]\s/.test(paragraph)
        ? {
            bullet: true,
            lines: paragraph
              .split(/(?=• )/)
              .map((item) => item.replace(/^[•\-*]\s*/, "").trim())
              .filter(Boolean),
          }
        : { bullet: false, lines: [paragraph] },
    );
}

/** Links for a whole lesson: result[page][paragraph][line]. A target is linked once per lesson. */
export function planLessonLinks({
  lessonCode,
  language,
  pages,
  signCodes,
  lessonCodes,
}: {
  lessonCode: string;
  language: string;
  pages: readonly { pageNumber: number; paragraphs: readonly LessonParagraph[] }[];
  signCodes: readonly string[];
  lessonCodes?: readonly string[];
}): InlineLinkMatch[][][][] {
  const used = new Set<string>();
  const flat = pages.map((page) => page.paragraphs.flatMap((paragraph) => paragraph.lines));
  const pinned = flat.map((lines) => lines.map(() => [] as InlineLinkMatch[]));

  // Curated lesson to sign links keep the page that explains the sign.
  for (const rule of lessonSignRules) {
    if (rule.lesson !== lessonCode || !signCodes.includes(rule.sign)) continue;
    const page = pages.findIndex((item) => item.pageNumber === rule.page);
    if (page === -1) continue;
    for (let line = 0; line < flat[page].length; line += 1) {
      const match = findPhrase(flat[page][line], rule.sign, { code: true });
      if (!match) continue;
      pinned[page][line].push({ ...match, href: `/traffic-signs/${rule.sign}` });
      used.add(`/traffic-signs/${rule.sign}`);
      break;
    }
  }

  return pages.map((page, index) => {
    const planned = planContextualLinks({
      blocks: flat[index],
      language,
      selfPath: `/lessons/${lessonCode}`,
      used,
      limit: 4,
      signCodes,
      lessonCodes,
      pinned: pinned[index],
    });
    let line = 0;
    return page.paragraphs.map((paragraph) => paragraph.lines.map(() => planned[line++]));
  });
}

/** Links for a traffic sign page. Blocks are description, guidance, then exceptions. */
export function planSignLinks({
  signCode,
  language,
  blocks,
  signCodes,
  lessonCodes,
}: {
  signCode: string;
  language: string;
  blocks: readonly string[];
  signCodes: readonly string[];
  lessonCodes: readonly string[];
}): InlineLinkMatch[][] {
  const used = new Set<string>();
  const pinned = blocks.map(() => [] as InlineLinkMatch[]);
  const rule = signLessonRules[signCode];
  const anchor = rule?.anchors[language.toLowerCase() as InlineLinkLanguage];
  const start = anchor ? (blocks[0] ?? "").indexOf(anchor) : -1;

  if (rule && anchor && start !== -1 && lessonCodes.includes(rule.lesson)) {
    const href = `/lessons/${rule.lesson}#section-${rule.section}`;
    pinned[0].push({ start, end: start + anchor.length, href });
    used.add(href);
  }

  return planContextualLinks({
    blocks,
    language,
    selfPath: `/traffic-signs/${signCode}`,
    used,
    limit: 3,
    signCodes,
    lessonCodes,
    pinned,
  });
}

/** A link written in an article, reduced to the unprefixed path used by the topics. */
export function normaliseTarget(href: string): string {
  let target = href.replace(/^https?:\/\/(www\.)?rijvia\.be/i, "");
  try {
    target = decodeURI(target);
  } catch {
    // Keep a badly encoded link as written.
  }
  return target.replace(/^\/(nl|fr|ar|en)(?=\/|$|#|\?)/, "") || "/";
}

/** The same article in the reader's language, when the topics or the theory-test article know it. */
function translatedArticle(path: string, locale: InlineLinkLanguage): string | undefined {
  const groups = [theoryTestArticle, ...contextualTopics.map((entry) => entry.href).filter((href) => typeof href !== "string")];
  return groups.find((group) => Object.values(group).includes(path))?.[locale];
}

/**
 * Where a link written in an article must lead: the article's own language, without the
 * redirects and dead ends of "/ar/exam/", "ar/exam" or an unprefixed path in a translation.
 * Returns a path without a locale prefix, or the written link when it is not a Rijvia page.
 */
export function articleLinkTarget(href: string, locale: InlineLinkLanguage): { path: string; keep: boolean } {
  const local = href.replace(/^https?:\/\/(www\.)?rijvia\.be(?=\/|$)/i, "") || "/";
  const rooted = /^(nl|fr|ar|en)\//.test(local) ? `/${local}` : local;
  if (!rooted.startsWith("/") || rooted.startsWith("//")) return { path: href, keep: true };

  const [, prefix = "en", rest = ""] = /^(?:\/(nl|fr|ar|en)(?=\/|$|[?#]))?(.*)$/.exec(rooted) ?? [];
  const [, pathname, suffix = ""] = /^([^?#]*)(.*)$/.exec(rest) ?? [];
  const path = (pathname ?? "").replace(/^\/+/, "/").replace(/(.)\/+$/, "$1") || "/";

  if (path.startsWith("/blog/")) {
    let decoded = path;
    try {
      decoded = decodeURI(path);
    } catch {
      // Keep a badly encoded address as written.
    }
    const translated = translatedArticle(decoded, locale);
    if (translated) return { path: `${translated}${suffix}`, keep: false };
    // An article address differs per language, so an unknown one stays as written.
    if (prefix !== locale) return { path: rooted.replace(/^\/en(?=\/)/, ""), keep: true };
  }
  return { path: `${path}${suffix}`, keep: false };
}
