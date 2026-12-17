import { render, screen } from "@testing-library/react";
import { InlineLinkText, type InlineLinkMatch } from "./inline-link-text";
import { planContextualLinks, planLessonLinks, planSignLinks, splitLessonContent } from "./contextual-links";

jest.mock("@/components/localized-link", () => ({
  __esModule: true,
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={String(href)} {...props}>{children}</a>
  ),
}));

const linked = (text: string, links: readonly InlineLinkMatch[]) =>
  links.map((link) => [text.slice(link.start, link.end), link.href]);

const lesson = (lessonCode: string, contents: string[], signCodes: string[] = [], language = "en") => {
  const pages = contents.map((content, index) => ({ pageNumber: index + 1, paragraphs: splitLessonContent(content) }));
  const plan = planLessonLinks({ lessonCode, language, pages, signCodes });
  return pages.flatMap((page, p) =>
    page.paragraphs.flatMap((paragraph, q) => paragraph.lines.flatMap((line, l) => linked(line, plan[p][q][l]))),
  );
};

it("renders a link around the existing words without changing the text", () => {
  const text = "The B19 sign applies; the braking distance grows.";
  const [links] = planContextualLinks({ blocks: [text], language: "en", selfPath: "/lessons/les-1", signCodes: ["B19"] });
  const { container } = render(<InlineLinkText text={text} links={links} />);
  expect(screen.getByRole("link", { name: "B19" })).toHaveAttribute("href", "/traffic-signs/B19");
  expect(screen.getByRole("link", { name: "braking distance" })).toHaveAttribute("href", "/lessons/les-14#section-3");
  expect(container.textContent).toBe(text);
});

it("links each sign once per lesson and never a code inside another code", () => {
  expect(lesson("les-27", ["E9a, E9g and E9a apply here; E1 is another sign.", "E9a again."], ["E9a", "E9g"])).toEqual([
    ["E9a", "/traffic-signs/E9a"],
    ["E9g", "/traffic-signs/E9g"],
  ]);
});

it("puts a curated sign link on the page that explains the sign", () => {
  const pages = [1, 6].map((pageNumber) => ({ pageNumber, paragraphs: splitLessonContent("B19 is named here.") }));
  const plan = planLessonLinks({ lessonCode: "les-15", language: "en", pages, signCodes: ["B19"] });
  expect(plan[0][0][0]).toHaveLength(0);
  expect(plan[1][0][0]).toHaveLength(1);
});

it("links list items and skips the lesson's own topic", () => {
  expect(lesson("les-14", ["• The braking distance. • A motorway entry."])).toEqual([
    ["motorway", "/lessons/les-6#section-1"],
  ]);
});

it("does not treat licence categories as signs or hazard lights as traffic lights", () => {
  expect(lesson("les-9", ["Category A1 and C1."], ["A1", "C1"])).toEqual([]);
  expect(lesson("les-5", ["category B with C1 attached"], ["C1"])).toEqual([["C1", "/traffic-signs/C1"]]);
  expect(lesson("les-3", ["رخصة من فئة C1"], ["C1"], "ar")).toEqual([]);
  expect(lesson("les-8", ["يشغل السائق الإشارات الضوئية الأربعة."], [], "ar")).toEqual([]);
});

it("does not match a phrase inside a longer word", () => {
  expect(lesson("les-1", ["De fietsstraatjes en ritsenrij."], [], "nl")).toEqual([]);
});

it.each([
  ["nl", "fietszone"],
  ["fr", "zone cyclable"],
  ["en", "cycle zone"],
  ["ar", "منطقة الدراجات"],
])("links the existing F113 lesson phrase in %s", (language, anchor) => {
  const text = `Before ${anchor} after`;
  const [links] = planSignLinks({ signCode: "F113", language, blocks: [text], signCodes: ["F113"], lessonCodes: ["les-7"] });
  expect(linked(text, links)).toEqual([[anchor, "/lessons/les-7#section-5"]]);
});

it("omits a lesson link when the public lesson is unavailable", () => {
  const plan = planSignLinks({ signCode: "B17", language: "nl", blocks: ["De voorrang van rechts geldt."], signCodes: [], lessonCodes: [] });
  expect(plan[0]).toEqual([]);
});

it("links a related sign from a sign page but not the sign itself", () => {
  const text = "B19 is coupled to B21 on the other side.";
  const [links] = planSignLinks({ signCode: "B19", language: "en", blocks: [text], signCodes: ["B19", "B21"], lessonCodes: [] });
  expect(linked(text, links)).toEqual([["B21", "/traffic-signs/B21"]]);
});

it("leaves words that cite another site's page as plain text", () => {
  const plan = (text: string, language: string) => planContextualLinks({ blocks: [text], language, selfPath: "/blog/x" })[0];
  expect(plan("According to the theory test page on the official website.", "en")).toEqual([]);
  expect(plan("Un document officiel : une page consacrée à l’examen théorique du permis B.", "fr")).toEqual([]);
  expect(plan("Read it before your theory test.", "en")).toHaveLength(1);
});

it("links the booking, documents and Arabic-exam articles from the sentences that already say it", () => {
  const plan = (text: string, language: string) =>
    planContextualLinks({ blocks: [text], language, selfPath: "/lessons/les-2" })[0].map((link) => [text.slice(link.start, link.end), link.href]);
  expect(plan("Anders maak je zelf een afspraak bij een examencentrum.", "nl")).toEqual([["zelf een afspraak", "/blog/afspraak-theorie-examen-boeken-belgie"]]);
  expect(plan("Neem je identiteitskaart mee. Een kopie wordt niet aanvaard.", "nl")).toEqual([["identiteitskaart mee", "/blog/documenten-theoretisch-rijexamen-belgie"]]);
  expect(plan("Sinon, vous prenez vous-même rendez-vous auprès d’un centre d’examen.", "fr")).toEqual([["prenez vous-même rendez-vous", "/blog/prendre-rendez-vous-examen-theorique-belgique"]]);
  expect(plan("You choose this when you register. Arabic is not an option.", "en")).toEqual([["Arabic is not an option", "/blog/theory-driving-test-in-arabic-in-belgium"]]);
  expect(plan("وإلا فتحجز الموعد بنفسك لدى مركز امتحان.", "ar")).toEqual([["فتحجز الموعد", "/blog/حجز-موعد-امتحان-السياقة-النظري-بلجيكا"]]);
});

it("links a sign's full official name when the text gives no code", () => {
  const plan = (text: string, language: string, selfPath = "/lessons/les-13") =>
    planContextualLinks({ blocks: [text], language, selfPath })[0].map((link) => [text.slice(link.start, link.end), link.href]);
  expect(plan("Let op het verschil met een autoweg.", "nl")).toEqual([["autoweg", "/traffic-signs/F9"]]);
  expect(plan("virage dangereux à gauche (A1).", "fr")).toEqual([["virage dangereux à gauche", "/traffic-signs/A1a"]]);
  // A sign page keeps its link to the built-up area lesson before the sign of the same words.
  expect(plan("the sign marking the start of a built-up area", "en", "/traffic-signs/C43")[0][1]).toContain("/lessons/les-7");
});
