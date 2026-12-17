import { PLAN_PRICE_EUR, formatEuro, formatPlanPrice } from "./payment-prices";

describe("plan prices", () => {
  it("keeps the amounts in sync with the Stripe prices", () => {
    expect(PLAN_PRICE_EUR).toEqual({
      RIJVIA_1_WEEK: 3.99,
      RIJVIA_2_WEEKS: 6.99,
      RIJVIA_4_WEEKS: 11.99,
    });
  });

  it.each([
    ["en", "€3.99"],
    ["ar", "€3.99"],
    ["nl", "€3,99"],
    ["fr", "3,99 €"],
  ])("writes the weekly plan price for %s as %s", (language, expected) => {
    expect(formatPlanPrice("RIJVIA_1_WEEK", language)).toBe(expected);
  });

  it.each([
    ["en", "€6.99", "€11.99"],
    ["nl", "€6,99", "€11,99"],
    ["fr", "6,99 €", "11,99 €"],
  ])("formats the two-week and four-week plans for %s", (language, twoWeeks, fourWeeks) => {
    expect(formatPlanPrice("RIJVIA_2_WEEKS", language)).toBe(twoWeeks);
    expect(formatPlanPrice("RIJVIA_4_WEEKS", language)).toBe(fourWeeks);
  });

  it("always shows two decimals and falls back to the English style", () => {
    expect(formatEuro(7, "en")).toBe("€7.00");
    expect(formatEuro(7, "nl")).toBe("€7,00");
    expect(formatEuro(0.5, "de")).toBe("€0.50");
  });
});
