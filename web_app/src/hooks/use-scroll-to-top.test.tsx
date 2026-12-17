import { renderHook } from "@testing-library/react";
import {
  useScrollToTop,
  useScrollToTopOnSectionChange,
} from "@/hooks/use-scroll-to-top";

describe("useScrollToTop", () => {
  let scrollTo: jest.SpyInstance;

  beforeEach(() => {
    scrollTo = jest.spyOn(window, "scrollTo").mockImplementation(() => {});
  });

  afterEach(() => scrollTo.mockRestore());

  it("moves to the top on mount and again only when the screen changes", () => {
    const { rerender } = renderHook(({ screen }) => useScrollToTop(screen), {
      initialProps: { screen: 1 },
    });
    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, behavior: "instant" });

    // Selecting an answer or a timer tick re-renders without moving the learner.
    rerender({ screen: 1 });
    expect(scrollTo).toHaveBeenCalledTimes(1);

    rerender({ screen: 2 });
    expect(scrollTo).toHaveBeenCalledTimes(2);
  });

  it("leaves the position alone while disabled", () => {
    const { rerender } = renderHook(
      ({ enabled }) => useScrollToTop("intro", enabled),
      { initialProps: { enabled: false } },
    );
    expect(scrollTo).not.toHaveBeenCalled();

    rerender({ enabled: true });
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });
});

describe("useScrollToTopOnSectionChange", () => {
  let scrollTo: jest.SpyInstance;

  beforeEach(() => {
    scrollTo = jest.spyOn(window, "scrollTo").mockImplementation(() => {});
  });

  afterEach(() => scrollTo.mockRestore());

  const render = () =>
    renderHook(
      ({ section, search }) => useScrollToTopOnSectionChange(section, search),
      { initialProps: { section: "overview", search: "" } },
    );

  it("moves to the top when a link switches the section", () => {
    const { rerender } = render();
    expect(scrollTo).not.toHaveBeenCalled();

    rerender({ section: "progress", search: "section=progress" });
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });

  it("leaves Back and Forward to the browser, once", () => {
    const { rerender } = render();
    window.dispatchEvent(new PopStateEvent("popstate"));
    rerender({ section: "progress", search: "section=progress" });
    expect(scrollTo).not.toHaveBeenCalled();

    // Back within one section must not swallow the next link.
    window.dispatchEvent(new PopStateEvent("popstate"));
    rerender({ section: "progress", search: "section=progress&page=2" });
    rerender({ section: "profile", search: "section=profile" });
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });
});
