import { render } from "@testing-library/react";
import LessonKeywordSupport from "./lesson-keyword-support";

it("shows the reviewed summary only for the lesson it was written for", () => {
  const { container } = render(<LessonKeywordSupport lessonCode="les-5" locale="ar" />);
  expect(container.querySelector("h2")?.textContent).toContain("مسار الدراجات");
});

it("adds no hardcoded text under a lesson without a reviewed summary", () => {
  // les-28 (alcohol and drugs) used to show a paragraph about parking.
  const { container } = render(<LessonKeywordSupport lessonCode="les-28" locale="ar" />);
  expect(container).toBeEmptyDOMElement();
});
