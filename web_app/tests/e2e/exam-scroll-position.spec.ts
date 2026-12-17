import { expect, test, type Locator, type Page } from "@playwright/test";
import { installFixtures, questionBank, sign, text } from "./helpers/exam-fixtures";

// Every exam screen must open at the start of its new content, whatever the reader
// had scrolled to. The assertions look at what is really visible, not only scrollY.

const phone = { width: 375, height: 560 };

const questionScreens = [
  { name: "theory simulator", route: "/exam/42", locale: "en" },
  { name: "category exam", route: "/exam?category=TH07", locale: "en" },
  { name: "sign exam", route: "/traffic-signs/A1b/exam/1", locale: "en" },
  { name: "mixed sign exam", route: "/practice/random", locale: "en" },
  { name: "sign exam in Arabic", route: "/ar/traffic-signs/A1b/exam/1", locale: "ar" },
] as const;

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

async function scrollToBottom(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(() => scrollY(page)).toBeGreaterThan(0);
}

/** Fully inside the viewport and not hidden behind the sticky header. */
async function expectReadable(target: Locator) {
  await expect(target).toBeInViewport({ ratio: 1 });
  await expect
    .poll(() =>
      target.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const hit = document.elementFromPoint(box.left + box.width / 2, box.top + 4);
        return Boolean(hit && element.contains(hit));
      }),
    )
    .toBe(true);
}

const questionTitle = (page: Page) => page.getByTestId("exam-question-title");
const resultHeading = (page: Page) => page.getByRole("heading", { level: 1 }).first();

async function openScreen(page: Page, route: string) {
  await page.goto(route);
  // Some screens refetch once while the account resolves; act on the settled page.
  await page.waitForLoadState("networkidle");
  if (route.endsWith("/practice/random")) {
    await scrollToBottom(page);
    await page.getByTestId("sign-exam-start-button").click();
  }
  await expect(questionTitle(page)).toBeVisible();
}

async function chooseFirstOption(page: Page) {
  const option = page.getByTestId("exam-option-card").first();
  await option.scrollIntoViewIfNeeded();
  const before = await scrollY(page);
  await option.click();
  await expect(page.getByTestId("exam-next")).toBeEnabled();
  // Picking an answer must never move the reader.
  expect(await scrollY(page)).toBe(before);
}

test.describe("exam screens open at the start of their content", () => {
  test.use({ viewport: phone });
  test.beforeEach(async ({ page }) => {
    await installFixtures(page);
  });

  for (const screen of questionScreens) {
    test(`${screen.name}: the first and every following question`, async ({ page }) => {
      await openScreen(page, screen.route);
      await expectReadable(questionTitle(page));

      for (const number of [2, 3]) {
        await chooseFirstOption(page);
        await scrollToBottom(page);
        await page.getByTestId("exam-next").click();
        await expect(page.getByTestId("exam-question-counter")).toHaveText(`${number} / 3`);
        await expectReadable(questionTitle(page));
      }
    });
  }

  test("a late question image does not push the question out of view", async ({ page }) => {
    let delayed = 0;
    await page.route("**/_next/image**", async (route) => {
      delayed += 1;
      await new Promise((resolve) => setTimeout(resolve, 800));
      await route.continue();
    });
    await openScreen(page, "/traffic-signs/A1b/exam/1");
    await chooseFirstOption(page);
    await scrollToBottom(page);
    await page.getByTestId("exam-next").click();
    await page.waitForLoadState("networkidle");
    await expectReadable(questionTitle(page));
    expect(delayed).toBeGreaterThan(0);
  });

  test("a long question still opens at its first line", async ({ page }) => {
    const long = Array(12).fill(text.en).join(" ");
    await page.route("**/api/proxy/sign-quiz/exam/A1b/1", (route) => route.fulfill({ json: {
      signCode: "A1b", examNumber: 1,
      questions: questionBank.map((question) => ({ ...question, questionEn: long })),
    } }));
    await openScreen(page, "/traffic-signs/A1b/exam/1");
    await chooseFirstOption(page);
    await scrollToBottom(page);
    await page.getByTestId("exam-next").click();
    await expect(page.getByTestId("exam-question-counter")).toHaveText("2 / 3");
    // The whole card is taller than a phone, so the first line is what must be visible.
    await expect(questionTitle(page)).toBeInViewport();
    await expect
      .poll(() => questionTitle(page).evaluate((node) => Math.round(node.getBoundingClientRect().top)))
      .toBeGreaterThanOrEqual(75);
    await expect.poll(() => scrollY(page)).toBe(0);
  });

  test("category exam result and restart", async ({ page }) => {
    await openScreen(page, "/exam?category=TH07");
    for (let answered = 0; answered < 3; answered += 1) {
      await chooseFirstOption(page);
      await scrollToBottom(page);
      await page.getByTestId("exam-next").click();
      if (answered < 2) {
        await expect(page.getByTestId("exam-question-counter")).toHaveText(`${answered + 2} / 3`);
      }
    }
    const completed = page.getByRole("button", { name: "New category exam" });
    await expect(completed).toBeVisible();
    await expect.poll(() => scrollY(page)).toBe(0);
    await scrollToBottom(page);
    await completed.click();
    await expect(page.getByTestId("exam-question-counter")).toHaveText("1 / 3");
    await expectReadable(questionTitle(page));
  });

  test("free category preview: the result opens at the top behind the plan offer", async ({ page }) => {
    await page.route(/\/TH07\/exam(\?|$)/, (route) => route.fulfill({ json: {
      category: { categoryCode: "TH07", nameEn: "Technical safety", questionCount: 3 },
      preview: true, serverTime: new Date().toISOString(),
      questions: [{ ...questionBank[0], contentImageUrl: sign.imageUrl, difficultyLevel: "MEDIUM",
        options: questionBank[0].choices.map((choice) => ({ id: choice.id, optionTextEn: choice.textEn })) }],
    } }));
    await openScreen(page, "/exam?category=TH07");
    await chooseFirstOption(page);
    await scrollToBottom(page);
    await page.getByTestId("exam-next").click();
    // The dialog locks page scrolling, which must not stop the result being positioned.
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect.poll(() => scrollY(page)).toBe(0);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page.getByRole("button", { name: "New category exam" })).toBeVisible();
    expect(await scrollY(page)).toBe(0);
  });

  test("sign practice result", async ({ page }) => {
    const answered: number[] = [];
    await page.route("**/api/proxy/sign-quiz/practice/**", (route) => {
      const path = new URL(route.request().url()).pathname;
      const answer = path.match(/\/questions\/(\d+)\/answer$/);
      if (answer) {
        const questionId = Number(answer[1]);
        answered.push(questionId);
        return route.fulfill({ json: {
          questionId, isCorrect: true, selectedChoiceId: questionId * 10 + 1,
          correctChoiceId: questionId * 10 + 1, correctTextEn: text.en, selectedTextEn: text.en,
          explanationEn: text.en, questionsAnswered: answered.length, totalQuestions: 3,
          sessionCompleted: answered.length === 3, signAccuracyPercentage: 100, signTotalAttempts: 1,
        } });
      }
      if (path.endsWith("/results")) return route.fulfill({ json: {
        sessionId: 7, signCode: sign.signCode, nameEn: sign.nameEn, status: answered.length === 3 ? "COMPLETED" : "IN_PROGRESS",
        totalQuestions: 3, correctAnswers: answered.length, wrongAnswers: 0, scorePercentage: 100, passed: true,
        startedAt: new Date().toISOString(),
        questionResults: answered.map((questionId) => ({
          questionId, questionRef: `qa-${questionId}`, difficulty: "MEDIUM", questionEn: text.en,
          isCorrect: true, correctChoiceId: questionId * 10 + 1, correctTextEn: text.en,
        })),
      } });
      return route.fulfill({ json: {
        sessionId: 7, signCode: sign.signCode, status: "IN_PROGRESS", totalQuestions: 3, questions: questionBank,
      } });
    });

    await page.goto("/traffic-signs/A1b/practice");
    await expect(questionTitle(page)).toBeVisible();
    for (let index = 0; index < 3; index += 1) {
      await chooseFirstOption(page);
      await scrollToBottom(page);
      await page.getByTestId("exam-next").click(); // confirm
      if (index < 2) {
        await expect(page.getByTestId("exam-next")).toBeEnabled();
        await scrollToBottom(page);
        await page.getByTestId("exam-next").click(); // next question
        await expectReadable(questionTitle(page));
      }
    }
    await expect(page.getByTestId("show-exam-answer-review")).toBeAttached();
    await expectReadable(resultHeading(page));
  });

  test("mixed sign exam result opens on the shared result screen", async ({ page }) => {
    const result = {
      sessionId: 42, status: "COMPLETED", startedAt: new Date().toISOString(), totalQuestions: 3,
      answeredCount: 3, correctAnswers: 3, wrongAnswers: 0, unanswered: 0, scorePercentage: 100,
      passed: true, passingScore: 2,
      questions: questionBank.map((question) => ({
        questionId: question.id, questionEn: text.en, signCode: sign.signCode, signImagePath: sign.imageUrl,
        selectedChoiceId: question.id * 10 + 1, selectedChoiceEn: text.en,
        correctChoiceId: question.id * 10 + 1, correctChoiceEn: text.en, isCorrect: true, wasTimeout: false,
        difficulty: "MEDIUM",
      })),
    };
    await page.route("**/api/proxy/sign-quiz/random-practice/check", (route) => route.fulfill({ json: result }));
    await page.route("**/api/proxy/sign-quiz/random-practice/42/results", (route) => route.fulfill({ json: result }));

    await openScreen(page, "/practice/random");
    for (let index = 0; index < 3; index += 1) {
      await chooseFirstOption(page);
      await scrollToBottom(page);
      await page.getByTestId("exam-next").click();
    }
    await expect(page).toHaveURL(/\/exam\/results\?randomSignExamId=42$/);
    await expect(page.getByTestId("mixed-sign-exam-result-card")).toHaveCount(1);
    // The trail names the exam the result came from, not the theory simulator.
    await expect(page.getByRole("navigation", { name: /breadcrumb/i })).not.toContainText("Theory");
    await expectReadable(resultHeading(page));
  });

  test("an abandoned mixed exam shows why, from the top of the intro", async ({ page }) => {
    await page.route("**/api/proxy/sign-quiz/random-practice/42/abandon", (route) => route.fulfill({ json: {} }));
    await page.clock.install();
    await openScreen(page, "/practice/random");
    await scrollToBottom(page);
    // Three questions left to time out in a row ends the attempt without saving it.
    for (const number of [1, 2, 3]) {
      await expect(page.getByTestId("exam-question-counter")).toHaveText(`${number} / 3`);
      await scrollToBottom(page);
      for (let second = 0; second < 16; second += 1) await page.clock.runFor(1000);
    }
    await expectReadable(page.getByRole("alert").filter({ hasText: "not saved" }));
  });

  test("a failed sign exam submission is reported and can be retried", async ({ page }) => {
    let attempts = 0;
    await page.route("**/api/proxy/sign-quiz/exam/A1b/1/submit", (route) => {
      attempts += 1;
      return route.fulfill({ status: 500, json: {} });
    });
    await openScreen(page, "/traffic-signs/A1b/exam/1");
    for (let index = 0; index < 3; index += 1) {
      await chooseFirstOption(page);
      await page.getByTestId("exam-next").click();
    }
    await expect(page.getByRole("alert").filter({ hasText: /submit/i })).toBeVisible();
    await expect(page.getByTestId("exam-next")).toBeEnabled();
    await page.getByTestId("exam-next").click();
    await expect.poll(() => attempts).toBe(2);
  });

  test("a failed mixed exam submission keeps the answers for a retry", async ({ page }) => {
    let attempts = 0;
    await page.route("**/api/proxy/sign-quiz/random-practice/check", (route) => {
      attempts += 1;
      return route.fulfill({ status: 500, json: {} });
    });
    await openScreen(page, "/practice/random");
    for (let index = 0; index < 3; index += 1) {
      await chooseFirstOption(page);
      await page.getByTestId("exam-next").click();
    }
    const retry = page.getByRole("button", { name: "Retry" });
    await expect(retry).toBeVisible();
    await retry.click();
    await expect.poll(() => attempts).toBe(2);
  });
});
