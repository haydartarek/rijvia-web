import type { Page } from "@playwright/test";
import { seedCookieConsent } from "./consent";

// Shared by the layout parity and scroll position suites: three questions in every
// exam mode, answered by the browser-level mocks below.
export const locales = ["en", "ar", "nl", "fr"] as const;
const cases = [
  { kind: "simulator", route: "/exam/42" },
  { kind: "category", route: "/exam?category=TH07" },
  { kind: "sign-1", route: "/traffic-signs/A1b/exam/1" },
  { kind: "sign-2", route: "/traffic-signs/A1b/exam/2" },
  { kind: "mixed", route: "/practice/random" },
] as const;
const image = "/icons/icon-maskable-192.png";
export const text = { en: "Check every approaching road user before you continue.",
  ar: "تحقق من جميع مستخدمي الطريق الذين يقتربون قبل مواصلة السير.",
  nl: "Controleer alle naderende weggebruikers voordat je verder rijdt.",
  fr: "Vérifiez tous les usagers de la route qui approchent avant de continuer." };
const options = [
  { en: "Reduce speed and check whether it is safe to continue.",
    ar: "خفف السرعة وتحقق من إمكانية مواصلة السير بأمان.",
    nl: "Verminder je snelheid en controleer of je veilig verder kunt rijden.",
    fr: "Réduisez votre vitesse et vérifiez si vous pouvez continuer sans danger." },
  { en: "Continue only after checking every approaching road user and giving priority when required.",
    ar: "واصل السير بعد التحقق من جميع مستخدمي الطريق القادمين وإعطاء الأولوية عند الحاجة.",
    nl: "Rijd pas verder nadat je alle naderende weggebruikers hebt gecontroleerd en waar nodig voorrang hebt verleend.",
    fr: "Continuez seulement après avoir vérifié tous les usagers qui approchent et donné la priorité si nécessaire." },
  { en: "Wait until the road is clear.", ar: "انتظر حتى يصبح الطريق خاليًا.",
    nl: "Wacht tot de weg vrij is.", fr: "Attendez que la route soit libre." },
];
const category = { categoryCode: "TH07", nameEn: "Technical safety", nameAr: "السلامة التقنية",
  nameNl: "Technische veiligheid", nameFr: "Sécurité technique", questionCount: 3,
  primary: true, displayOrder: 1 };
export const sign = { id: 1, signCode: "A1b", routeCode: "A1b", categoryCode: "A", imageUrl: image,
  nameEn: "Dangerous bend", nameAr: "منعطف خطير", nameNl: "Gevaarlijke bocht", nameFr: "Virage dangereux" };
export const questionBank = [1, 2, 3].map((id) => ({ id, questionRef: `qa-${id}`, signCode: "A1b",
  difficulty: "MEDIUM", showSign: true, imagePath: image, signImagePath: image,
  questionEn: text.en, questionAr: text.ar, questionNl: text.nl, questionFr: text.fr,
  choices: options.map((option, index) => ({ id: id * 10 + index + 1,
    textEn: option.en, textAr: option.ar, textNl: option.nl, textFr: option.fr })),
}));

export async function installFixtures(page: Page) {
  const user = { userId: 42, username: "exam_layout_qa", fullName: "Exam layout QA",
    email: "exam.layout@example.test", role: "STUDENT", preferredLanguage: null,
    isActive: true, createdAt: "2026-01-01T00:00:00Z" };
  const token = [ { alg: "none", typ: "JWT" },
    { sub: user.username, role: user.role, exp: Math.floor(Date.now() / 1000) + 3600 } ]
    .map((part) => Buffer.from(JSON.stringify(part)).toString("base64url")).join(".");
  const domain = new URL(process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000").hostname;
  await page.context().addCookies([
    { name: "token", value: `${token}.quality-assurance`, domain, path: "/", httpOnly: true, sameSite: "Lax" },
    { name: "csrf_token", value: "exam-layout-qa", domain, path: "/", sameSite: "Lax" },
  ]);
  await seedCookieConsent(page);
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: user }));
  const startedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 3600000).toISOString();
  const simulator = { examId: 42, startedAt, expiresAt, status: "IN_PROGRESS", totalQuestions: 3,
    accessMode: "FULL", accessState: "FULL_ACTIVE", timeLimitSeconds: 3600,
    questions: questionBank.map((question) => ({ questionId: question.id, questionOrder: question.id,
      questionTextEn: question.questionEn, questionTextAr: question.questionAr,
      questionTextNl: question.questionNl, questionTextFr: question.questionFr,
      imageUrl: image, difficultyLevel: question.difficulty,
      options: question.choices.map((choice) => ({ optionId: choice.id,
        optionTextEn: choice.textEn, optionTextAr: choice.textAr, optionTextNl: choice.textNl, optionTextFr: choice.textFr })),
    })),
  };
  await page.route("**/api/proxy/**", (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname.endsWith("/account/access")) return route.fulfill({ json: {
      active: true, unlimited: false, status: "ACTIVE", plan: "RIJVIA_1_WEEK", expiresAt,
    } });
    if (pathname.endsWith("/exams/simulations/active")) return route.fulfill({ json: { hasActiveExam: true, activeExam: simulator } });
    if (/\/exams\/simulations\/42\/questions\/\d+\/answer$/.test(pathname)) return route.fulfill({ json: { accessState: "FULL_ACTIVE" } });
    if (pathname.endsWith("/TH07/summary")) return route.fulfill({ json: category });
    if (pathname.endsWith("/TH07/exam")) return route.fulfill({ json: { category, serverTime: new Date().toISOString(),
      questions: questionBank.map((question) => ({ ...question, contentImageUrl: image,
        difficultyLevel: question.difficulty, options: question.choices.map((choice) => ({ id: choice.id,
          optionTextEn: choice.textEn, optionTextAr: choice.textAr, optionTextNl: choice.textNl, optionTextFr: choice.textFr })) })),
    } });
    if (/\/TH07\/questions\/\d+\/answer$/.test(pathname)) return route.fulfill({ json: {
      questionId: Number(pathname.split("/").at(-2)), isCorrect: true, correctOptionId: 11,
    } });
    if (pathname.endsWith("/traffic-signs/A1b")) return route.fulfill({ json: sign });
    if (/\/sign-quiz\/exam\/A1b\/[12]$/.test(pathname)) return route.fulfill({ json: {
      signCode: "A1b", examNumber: Number(pathname.split("/").at(-1)), questions: questionBank,
    } });
    if (pathname.endsWith("/sign-quiz/random-practice")) return route.fulfill({ json: {
      sessionId: 42, status: "IN_PROGRESS", startedAt, expiresAt, totalQuestions: 3, passingScore: 2, questions: questionBank,
    } });
    if (pathname.endsWith("/notifications/unread-count")) return route.fulfill({ json: { unreadCount: 0 } });
    return route.fulfill({ json: [] });
  });
}
