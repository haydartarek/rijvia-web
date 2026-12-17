import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { installFixtures, locales, text } from "./helpers/exam-fixtures";

const cases = [
  { kind: "simulator", route: "/exam/42" },
  { kind: "category", route: "/exam?category=TH07" },
  { kind: "sign-1", route: "/traffic-signs/A1b/exam/1" },
  { kind: "sign-2", route: "/traffic-signs/A1b/exam/2" },
  { kind: "mixed", route: "/practice/random" },
] as const;

async function layout(page: Page) {
  return page.evaluate(() => {
    const element = (id: string) => document.querySelector(`[data-testid="${id}"]`)! as HTMLElement;
    const style = (id: string, properties: string[]) => {
      const computed = getComputedStyle(element(id));
      return Object.fromEntries(properties.map((property) => [property, computed.getPropertyValue(property)]));
    };
    const card = element("exam-main-card");
    const status = element("exam-status-card");
    const actions = element("exam-actions");
    const image = element("exam-question-image");
    return {
      nextInside: card.contains(element("exam-next")),
      actionsOutside: !card.contains(actions),
      statusBeforeActions: Boolean(status.compareDocumentPosition(actions) & Node.DOCUMENT_POSITION_FOLLOWING),
      actionCount: actions.children.length,
      overflow: document.documentElement.scrollWidth > innerWidth,
      imageHeight: image.getBoundingClientRect().height,
      mediaLoaded: Array.from(image.querySelectorAll("img")).every((img) => img.complete && img.naturalWidth > 0),
      title: style("exam-question-title", ["font-size", "font-weight", "line-height", "text-align"]),
      question: style("exam-question-layout", ["gap", "padding-top", "padding-left", "grid-template-columns"]),
      options: style("exam-option-card", ["min-height", "padding-top", "padding-left", "border-radius"]),
      status: style("exam-status-card", ["padding-top", "padding-bottom", "border-radius"]),
      actions: style("exam-actions", ["grid-template-columns", "gap", "padding-top", "border-top-width"]),
      next: style("exam-next", ["height", "font-size", "font-weight", "border-radius", "box-shadow"]),
      image: style("exam-question-image", ["max-height", "padding-top", "padding-left", "border-radius"]),
    };
  });
}

for (const locale of locales) {
  test(`${locale}: every exam matches the simulator on mobile and desktop`, async ({ page }, testInfo: TestInfo) => {
    test.setTimeout(180000);
    await installFixtures(page);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      let baseline: Awaited<ReturnType<typeof layout>> | undefined;
      for (const item of cases) {
        await page.goto(`/${locale}${item.route}`);
        if (item.kind === "mixed") await page.getByTestId("sign-exam-start-button").click();
        await expect(page.getByTestId("exam-question-counter")).toHaveText("1 / 3");
        await expect(page.getByTestId("exam-question-title")).toHaveText(text[locale]);
        await expect(page.getByTestId("exam-option-card")).toHaveCount(3);
        await expect.poll(async () => (await layout(page)).mediaLoaded).toBe(true);
        const actual = await layout(page);
        expect(actual.nextInside, `${item.kind}: Next inside card`).toBe(true);
        expect(actual.actionsOutside, `${item.kind}: secondary actions outside card`).toBe(true);
        expect(actual.statusBeforeActions).toBe(true);
        expect(actual.actionCount).toBe(2);
        expect(actual.overflow, `${item.kind} ${width}px overflow`).toBe(false);
        if (width < 1024) expect(actual.imageHeight).toBeLessThanOrEqual(900 * 0.28 + 1);
        if (baseline) for (const part of ["title", "question", "options", "status", "actions", "next", "image"] as const) {
          expect(actual[part], `${item.kind} ${part} differs from simulator`).toEqual(baseline[part]);
        }
        else baseline = actual;
        if ((locale === "en" && width === 1280) || (locale === "ar" && width === 390)) {
          const screenshot = testInfo.outputPath(`${item.kind}-${locale}-${width}.png`);
          await page.screenshot({ path: screenshot, fullPage: true });
          await testInfo.attach(`${item.kind}-${width}`, { path: screenshot, contentType: "image/png" });
        }
        await page.getByTestId("exam-option-card").first().click();
        await expect(page.getByTestId("exam-next")).toBeEnabled();
        await page.getByTestId("exam-next").click();
        await expect(page.getByTestId("exam-question-counter")).toHaveText("2 / 3");
        await expect(page.getByTestId("exam-timer-slot")).toHaveCount(item.kind === "category" ? 0 : 1);
        expect(errors).toEqual([]);
      }
    }
  });
}

test("mixed exam opens the first question at the top after a scrolled intro", async ({ page }, testInfo) => {
  test.setTimeout(90000);
  await installFixtures(page);
  for (const locale of locales) {
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/practice/random`);
      const start = page.getByTestId("sign-exam-start-button");
      await expect(start).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await start.click();
      const title = page.getByTestId("exam-question-title");
      await expect(title).toHaveText(text[locale]);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
      const titleBox = await title.boundingBox();
      const navigationBox = await page.locator("nav").first().boundingBox();
      expect(titleBox!.y).toBeGreaterThanOrEqual(navigationBox!.y + navigationBox!.height);
      if ((locale === "en" && width === 1280) || (locale === "ar" && width === 390)) {
        const screenshot = testInfo.outputPath(`mixed-${locale}-${width}.png`);
        await page.screenshot({ path: screenshot, fullPage: true });
        await testInfo.attach(`mixed-${locale}-${width}`, { path: screenshot, contentType: "image/png" });
      }
    }
  }
});
