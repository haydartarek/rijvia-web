import { getRequestLocale } from "@/lib/server/request-locale";
import type { Metadata } from "next";
import { getLocalizedLessonSeo, getPublishedLessonSeo } from "@/lib/learning-seo-copy";
import {
  DEFAULT_APP_URL,
  getAlternateOpenGraphLocales,
  getOpenGraphLocale,
} from "@/lib/site-copy";
import { buildAbsoluteUrl, toBrandedMetadataTitle, toMetadataDescription } from "@/lib/seo";
import { getPublicLesson } from "@/lib/server/public-catalog";
import { buildLocalizedUrl } from "@/lib/i18n-routing";
import { getLocalizedAlternates } from "@/lib/localized-seo";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || DEFAULT_APP_URL;

const WAVE_ONE_METADATA: Record<string, { title: string; description?: string }> = {
  "nl:les-1": {
    title: "Soorten voertuigen: fiets, bromfiets, speedpedelec",
    description: "Soorten voertuigen in België: voortbewegingstoestel, fiets, bromfiets, speedpedelec, motorfiets en auto. Leer het onderscheid voor je theorie-examen.",
  },
  "en:les-1": {
    title: "Types of Vehicles in Belgium: Bike, Moped, Car",
    description: "Types of vehicles in Belgium: mobility devices, bicycles, mopeds, speed pedelecs, motorcycles and cars. Learn the differences for your theory test.",
  },
  "fr:les-1": {
    title: "Types de véhicules en Belgique : vélo, cyclomoteur",
    description: "Les types de véhicules en Belgique : engins de déplacement, cycles, cyclomoteurs, speed pedelecs, motos et voitures. Pour réussir l’examen théorique.",
  },
  "ar:les-1": {
    title: "أنواع المركبات في بلجيكا: دراجة، مركبة آلية، سيارة",
    description: "أنواع المركبات في بلجيكا: وسائل التنقّل والدراجات والدراجات ذات المحرك الخفيف وspeed pedelec والدراجات النارية والسيارات. افهم الفروق قبل الامتحان النظري.",
  },
  "nl:les-2": {
    title: "Rijbewijs B behalen: theorie, M36, M18, praktijk",
    description: "Rijbewijs B in Vlaanderen: theorie-examen vanaf 17 jaar, voorlopig rijbewijs M36 of M18, praktijkexamen en definitief rijbewijs. Alle stappen op een rij.",
  },
  "en:les-2": {
    title: "Category B Licence in Belgium: Steps, M36, M18",
    description: "Category B licence in Flanders: theory test from 17, provisional licence M36 or M18, practical test and full licence. All the steps explained.",
  },
  "fr:les-2": {
    title: "Permis B en Belgique : étapes, M36, M18, pratique",
    description: "Permis B en Flandre : examen théorique dès 17 ans, permis provisoire M36 ou M18, examen pratique et permis définitif. Toutes les étapes.",
  },
  "ar:les-2": {
    title: "رخصة القيادة B في بلجيكا: الخطوات وM36 وM18",
    description: "رخصة القيادة B في فلاندرز: الامتحان النظري من 17 سنة، الرخصة المؤقتة M36 أو M18، الامتحان العملي والرخصة النهائية. كل الخطوات.",
  },
  "nl:les-3": {
    title: "Rijbaan, middenrijbaan en zijdelingse strook",
    description: "Wat is de openbare weg, de rijbaan, een middenrijbaan en een zijdelingse strook? Uitleg met maximumsnelheden per gewest en gevaarsborden.",
  },
  "en:les-3": {
    title: "Carriageway, Central Carriageway, Lateral Strip",
    description: "What are the public road, the carriageway, a central carriageway and a lateral strip? Belgian rules, speed limits per region and warning signs.",
  },
  "fr:les-3": {
    title: "Chaussée à voie centrale et bande latérale",
    description: "Voie publique, chaussée, chaussée à voie centrale et bande latérale : définitions, vitesses maximales par région et panneaux de danger.",
  },
  "ar:les-3": {
    title: "الطريق العام والـrijbaan والـmiddenrijbaan",
    description: "ما هو الطريق العام والـrijbaan والـmiddenrijbaan والـzijdelingse strook؟ القواعد في بلجيكا والسرعات القصوى لكل إقليم وإشارات الخطر.",
  },
  "nl:les-4": {
    title: "Rijstroken, ritsen en busstrook uitgelegd",
    description: "Hoe herken je rijstroken, wanneer moet je ritsen, wie mag op de busstrook en wat is een verdrijvingsvlak? Regels en borden voor het examen.",
  },
  "en:les-4": {
    title: "Traffic Lanes, Zipper Merge, Bus Lane",
    description: "How do you recognise traffic lanes, when must you zipper merge, who may use a bus lane and what is a hatched area? Belgian rules and signs.",
  },
  "fr:les-4": {
    title: "Bandes de circulation, insertion en alternance",
    description: "Bandes de circulation, insertion en alternance, bande bus et zone d’évitement : les règles et panneaux à connaître pour l’examen théorique.",
  },
  "ar:les-4": {
    title: "المسارات والاندماج بالتناوب ومسار الحافلات",
    description: "كيف تميّز مسارات السير؟ متى يجب الاندماج بالتناوب (ritsen)؟ من يستعمل مسار الحافلات؟ وما منطقة الخطوط المائلة؟ القواعد والإشارات في بلجيكا.",
  },
  "nl:les-5": {
    title: "Fietspad en voorrang: regels voor fietsers",
    description: "Leer het verschil tussen een fietspad en fietssuggestiestrook, wie voorrang heeft bij een oversteekplaats en welke regels gelden in een fietszone.",
  },
  "en:les-5": {
    title: "Cycle Paths and Cyclist Priority in Belgium",
    description: "Learn Belgian cycle path rules, cyclist crossing priorities, advisory cycle lanes and cycle zones for your category B driving theory exam.",
  },
  "fr:les-5": {
    title: "Piste cyclable et priorité des cyclistes",
    description: "Découvrez les règles des pistes cyclables, les priorités aux passages pour cyclistes et les bandes cyclables suggérées en Belgique.",
  },
  "ar:les-5": {
    title: "مسار الدراجات وأولوية عبورها في بلجيكا",
    description: "تعلم قواعد مسارات الدراجات والفرق بين المسار الإلزامي والممر الإرشادي وأولوية عبور الدراجات استعدادًا لامتحان السياقة النظري في بلجيكا.",
  },
  "nl:les-6": {
    title: "Autosnelweg: oprit, uitrit en afrit uitgelegd",
    description: "Hoe rijd je veilig op de autosnelweg? Leer de snelheidsregels, invoegen via de oprit, uitvoegen via de afrit of uitrit en wat je doet bij pech of file.",
  },
  "nl:les-9": {
    title: "Is een fiets een voertuig? Bestuurders uitgelegd",
    description: "Is een fiets een voertuig? Leer wanneer je een bestuurder bent, wat als voertuig telt en wat de maximaal toegelaten massa (MTM) betekent.",
  },
  "nl:les-19": {
    title: "Ontruimingspijl en tramlichten bij verkeerslichten",
    description: "Wat betekenen rood, groen en knipperend oranjegeel? Leer de groene ontruimingspijl, de lichten voor tram en openbaar vervoer en de rijstrooksignalen.",
  },
  "nl:les-8": {
    title: "Voetgangers, zebrapad en voetgangerszone in België",
    description: "Wanneer hebben voetgangers voorrang en welke regels gelden aan een zebrapad of in een voetgangerszone? Uitleg van de Belgische regels voor het examen.",
  },
  "en:les-27": {
    title: "Blue zones, parking discs and parking signs",
    description: "How do you use a blue-zone parking disc in Belgium? Set the arrival time, know the two-hour limit and read the parking signs for the theory exam.",
  },
  "nl:les-24": {
    title: "Verkeersbord D1: verschil met eenrichtingsweg",
    description: "Verkeersbord D1 (gebodsbord): wat betekent verplichte rijrichting en wat is het verschil met een eenrichtingsweg? Uitleg voor het theorie-examen.",
  },
  "ar:les-14": {
    title: "مسافة التوقف ومسافة الفرملة: الفرق بينهما",
    description: "مسافة التوقف = مسافة رد الفعل + مسافة الفرملة. تعرّف على زمن رد الفعل ومسافة الأمان وكيف ترتبط هذه المسافات ببعضها في امتحان السياقة النظري في بلجيكا.",
  },
  "nl:les-25": {
    title: "Verboden parkeren en stilstaan: de regels",
    description: "Wat is het verschil tussen stilstaan en parkeren in België? Leer waar parkeren verboden is en waar je je voertuig wel mag opstellen.",
  },
  "fr:les-10": {
    title: "MMA : masse maximale autorisée et masse en charge",
    description: "Que signifie la MMA, la masse maximale autorisée ? Comprenez la différence avec la masse en charge et ce que cela change pour le permis B en Belgique.",
  },
  "fr:les-19": {
    title: "Feux de circulation en Belgique et feux de tram",
    description: "Que signifient le feu rouge, vert, jaune-orange fixe et clignotant ? Découvrez les feux de circulation en Belgique, les flèches vertes et les feux de tram.",
  },
  "en:les-19": {
    title: "Belgian traffic lights: red, amber, green, arrows",
    description: "What do red, green, steady amber and flashing amber traffic lights mean in Belgium? Learn green arrows, lane signals and public transport lights.",
  },
};

type LessonLayoutProps = Readonly<{
  children: React.ReactNode;
  params: Promise<{ lessonId: string }>;
}>;

export async function generateMetadata({
  params,
}: Pick<LessonLayoutProps, "params">): Promise<Metadata> {
  const { lessonId } = await params;
  const lesson = await getPublicLesson(lessonId);

  if (!lesson) {
    // Lookup failed: a truly missing lesson already got its HTTP 404 from the
    // proxy (lib/server/catalog-route-status.ts), so this is an outage. Do not
    // mark a real lesson noindex, and keep it canonical to itself (not to the
    // /lessons listing it would inherit from the segment layout).
    const locale = await getRequestLocale();
    return {
      alternates: getLocalizedAlternates(
        `/lessons/${encodeURIComponent(lessonId)}`,
        locale,
        APP_URL,
      ),
    };
  }

  const locale = await getRequestLocale();
  const copy = getLocalizedLessonSeo(lesson, locale);
  const publishedSeo = getPublishedLessonSeo(lesson, locale);

  const routePath = `/lessons/${encodeURIComponent(lesson.lessonCode)}`;
  const canonical = buildLocalizedUrl(routePath, locale, APP_URL);
  const isDutchLesson24CtrPilot = locale === "nl" && lesson.lessonCode === "les-24";
  const isArabicLesson14CtrPilot = locale === "ar" && lesson.lessonCode === "les-14";
  const isDutchLesson16CtrPilot = locale === "nl" && lesson.lessonCode === "les-16";
  const isDutchLesson12CtrPilot = locale === "nl" && lesson.lessonCode === "les-12";
  const waveOneMetadata = WAVE_ONE_METADATA[`${locale}:${lesson.lessonCode}`];
  const fallbackDescription = toMetadataDescription(
    waveOneMetadata?.description ?? (isDutchLesson24CtrPilot
      ? "Wat betekent verkeersbord D1? Leer het verschil tussen verplichte rijrichting en eenrichtingsweg, met uitleg over verkeersborden en hindernissen in België."
      : isArabicLesson14CtrPilot
        ? "ما الفرق بين مسافة التوقف ومسافة الفرملة؟ تعرّف على زمن رد الفعل ومسافة رد الفعل ومسافة الأمان، وكيف ترتبط هذه المفاهيم بقواعد السياقة النظرية في بلجيكا."
        : isDutchLesson16CtrPilot
          ? "Wanneer mag je rechts inhalen in België? Leer het verschil tussen inhalen en voorbijrijden, wanneer links inhalen geldt en hoe je veilig afstand houdt."
          : isDutchLesson12CtrPilot
            ? "Wanneer gebruik je dimlichten, grootlichten of mistlichten in België? Ontdek de regels voor standlichten, waarschuwingslichten en het theorie-examen."
            : copy.description),
    copy.fallbackDescription,
  );
  const description = publishedSeo.description ?? fallbackDescription;
  const title = toBrandedMetadataTitle(
    publishedSeo.title ?? waveOneMetadata?.title ?? (isArabicLesson14CtrPilot
        ? "مسافة التوقف ومسافة الفرملة | زمن رد الفعل في السياقة"
        : isDutchLesson16CtrPilot
          ? "Rechts inhalen of voorbijrijden? Regels in België"
          : isDutchLesson12CtrPilot
            ? "Wanneer dimlichten, grootlichten en mistlichten gebruiken?"
            : copy.title),
  );
  const image = buildAbsoluteUrl("/opengraph-image", APP_URL);

  return {
    title: { absolute: title },
    description,
    alternates: getLocalizedAlternates(routePath, locale, APP_URL),
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "RijVia",
      locale: getOpenGraphLocale(locale),
      alternateLocale: getAlternateOpenGraphLocales(locale),
      type: "article",
      images: [
        { url: image, width: 1200, height: 630, alt: copy.imageAlt },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    robots: { index: true, follow: true },
  };
}

export default async function LessonLayout({
  children,
}: LessonLayoutProps) {
  return children;
}
