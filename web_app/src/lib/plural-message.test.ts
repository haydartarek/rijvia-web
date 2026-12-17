import { applyPlurals } from "@/lib/plural-message";

const ARABIC_DAYS = "منذ {n:one=يوم;two=يومين;few=# أيام;many=# يومًا;other=# يوم}";

describe("applyPlurals", () => {
  it.each([
    [1, "منذ يوم"],
    [2, "منذ يومين"],
    [3, "منذ 3 أيام"],
    [10, "منذ 10 أيام"],
    [11, "منذ 11 يومًا"],
    [21, "منذ 21 يومًا"],
    [99, "منذ 99 يومًا"],
    [100, "منذ 100 يوم"],
    [103, "منذ 103 أيام"],
  ])("agrees an Arabic count of %s", (n, expected) => {
    expect(applyPlurals(ARABIC_DAYS, { n }, "ar")).toBe(expected);
  });

  it.each([
    ["en", 1, "It has been 1 day"],
    ["en", 5, "It has been 5 days"],
    ["nl", 1, "Het is 1 dag geleden"],
    ["nl", 3, "Het is 3 dagen geleden"],
    ["fr", 1, "Il y a 1 jour"],
    ["fr", 2, "Il y a 2 jours"],
  ])("agrees a %s count of %s", (language, days, expected) => {
    const message = {
      en: "It has been {days:one=# day;other=# days}",
      nl: "Het is {days:one=# dag;other=# dagen} geleden",
      fr: "Il y a {days:one=# jour;other=# jours}",
    }[language as "en" | "nl" | "fr"];
    expect(applyPlurals(message, { days }, language)).toBe(expected);
  });

  it("reads a count that arrives as a string, as stored notification parameters do", () => {
    expect(applyPlurals("{days:one=# day;other=# days}", { days: "1" }, "en")).toBe("1 day");
  });

  it("falls back to the other form when the exact one is missing", () => {
    expect(applyPlurals("{n:other=# items}", { n: 1 }, "en")).toBe("1 items");
  });

  it("leaves text without the syntax, or without its parameter, as it is", () => {
    expect(applyPlurals("Continue to: {lesson}", { lesson: "A" }, "en")).toBe("Continue to: {lesson}");
    expect(applyPlurals("{days:one=# day;other=# days}", { other: 1 }, "en")).toBe(
      "{days:one=# day;other=# days}",
    );
    expect(applyPlurals("{days:one=# day;other=# days}", undefined, "en")).toBe(
      "{days:one=# day;other=# days}",
    );
  });
});
