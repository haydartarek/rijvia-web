import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { seedCookieConsent } from "./helpers/consent";

const locales = ["en", "nl", "fr", "ar"] as const;
type Locale = (typeof locales)[number];
const messages = Object.fromEntries(
  locales.map((locale) => [
    locale,
    JSON.parse(fs.readFileSync(path.join(process.cwd(), "src", "messages", `${locale}.json`), "utf8")),
  ]),
) as Record<Locale, Record<string, string>>;

type AnswerOutcome = "expired" | "not-active" | "other-conflict" | "ok";

const image = "/icons/icon-maskable-192.png";

async function installFixtures(page: Page, options: { answer: AnswerOutcome; hasActiveExam?: boolean }) {
  const user = { userId: 42, username: "exam_expiry_qa", fullName: "Exam expiry QA",
    email: "exam.expiry@example.test", role: "STUDENT", preferredLanguage: null,
    isActive: true, createdAt: "2026-01-01T00:00:00Z" };
  const token = [ { alg: "none", typ: "JWT" },
    { sub: user.username, role: user.role, exp: Math.floor(Date.now() / 1000) + 3600 } ]
    .map((part) => Buffer.from(JSON.stringify(part)).toString("base64url")).join(".");
  const domain = new URL(process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000").hostname;
  await page.context().addCookies([
    { name: "token", value: `${token}.quality-assurance`, domain, path: "/", httpOnly: true, sameSite: "Lax" },
    { name: "csrf_token", value: "exam-expiry-qa", domain, path: "/", sameSite: "Lax" },
  ]);
  await seedCookieConsent(page);
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: user }));

  const startedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 3600000).toISOString();
  const exam = { examId: 42, startedAt, expiresAt, status: "IN_PROGRESS", totalQuestions: 3,
    accessMode: "FULL", accessState: "FULL_ACTIVE", timeLimitSeconds: 3600,
    questions: [1, 2, 3].map((id) => ({ questionId: id, questionOrder: id,
      questionTextEn: `Question ${id}`, questionTextAr: `Question ${id}`,
      questionTextNl: `Question ${id}`, questionTextFr: `Question ${id}`,
      imageUrl: image, difficultyLevel: "MEDIUM",
      options: [1, 2, 3].map((n) => ({ optionId: id * 10 + n,
        optionTextEn: `Option ${n}`, optionTextAr: `Option ${n}`, optionTextNl: `Option ${n}`, optionTextFr: `Option ${n}` })),
    })),
  };
  const requests: string[] = [];
  await page.route("**/api/proxy/**", (route) => {
    const request = route.request();
    const pathname = new URL(request.url()).pathname;
    if (request.method() !== "GET") requests.push(`${request.method()} ${pathname}`);
    if (pathname.endsWith("/account/access")) return route.fulfill({ json: {
      active: true, unlimited: false, status: "ACTIVE", plan: "RIJVIA_1_WEEK", expiresAt } });
    if (pathname.endsWith("/exams/simulations/active")) return route.fulfill({
      json: options.hasActiveExam === false ? { hasActiveExam: false } : { hasActiveExam: true, activeExam: exam } });
    if (/\/exams\/simulations\/42\/questions\/\d+\/answer$/.test(pathname)) {
      if (options.answer === "expired") return route.fulfill({ status: 409, json: {
        error: "ExamExpiredException", message: "Exam time limit exceeded", examId: 42 } });
      if (options.answer === "not-active") return route.fulfill({ status: 409, json: {
        error: "ExamNotActiveException", message: "Exam is not active" } });
      if (options.answer === "other-conflict") return route.fulfill({ status: 409, json: {
        error: "SomeOtherConflict", message: "Conflict" } });
      return route.fulfill({ json: { accessState: "FULL_ACTIVE" } });
    }
    if (pathname.endsWith("/notifications/unread-count")) return route.fulfill({ json: { unreadCount: 0 } });
    return route.fulfill({ json: [] });
  });
  return requests;
}

for (const locale of locales) {
  test(`${locale}: an answer rejected as expired ends the attempt without results`, async ({ page }) => {
    const requests = await installFixtures(page, { answer: "expired" });

    await page.goto(`/${locale}/exam/42`);
    await expect(page.getByTestId("exam-question-title")).toBeVisible();
    await page.getByTestId("exam-option-card").first().click();

    await expect(page.getByRole("heading", { level: 1, name: messages[locale]["exam.expired_title"] })).toBeVisible();
    await expect(page.getByTestId("exam-option-card")).toHaveCount(0);
    await expect(page.getByText(messages[locale]["exam.answer_save_failed"])).toHaveCount(0);
    await expect(page.getByRole("link", { name: messages[locale]["exam.session_ended_action"] })).toBeVisible();

    // Nothing is completed or revived: no submit call, no result analytics page.
    await page.waitForTimeout(500);
    expect(page.url()).not.toContain("/results");
    expect(requests.filter((entry) => entry.endsWith("/submit"))).toEqual([]);
  });
}

test("an answer sent after the exam ended shows the closed-exam message", async ({ page }) => {
  await installFixtures(page, { answer: "not-active" });

  await page.goto("/en/exam/42");
  await page.getByTestId("exam-option-card").first().click();

  await expect(page.getByText(messages.en["exam.answer_closed"]).first()).toBeVisible();
  await expect(page.getByText(messages.en["exam.answer_save_failed"])).toHaveCount(0);
});

test("a different 409 conflict keeps the question and the generic error", async ({ page }) => {
  await installFixtures(page, { answer: "other-conflict" });

  await page.goto("/en/exam/42");
  await page.getByTestId("exam-option-card").first().click();

  await expect(page.getByText(messages.en["exam.answer_save_failed"]).first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: messages.en["exam.expired_title"] })).toHaveCount(0);
  await expect(page.getByTestId("exam-question-title")).toBeVisible();
});

test("an exam the server no longer reports as active does not reopen or show results", async ({ page }) => {
  await installFixtures(page, { answer: "ok", hasActiveExam: false });

  await page.goto("/en/exam/42");

  await expect(page).toHaveURL(/\/exam$/);
  await expect(page.getByTestId("exam-question-title")).toHaveCount(0);
  expect(page.url()).not.toContain("/results");
});
