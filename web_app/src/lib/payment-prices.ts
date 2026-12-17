import type { PaymentPlan } from "@/services/paymentService";

/**
 * Display prices of the one-time plans, in euros. These mirror the Stripe prices
 * (the amount actually charged always comes from the Stripe price on the Backend).
 */
export const PLAN_PRICE_EUR: Record<PaymentPlan, number> = {
  RIJVIA_1_WEEK: 3.99,
  RIJVIA_2_WEEKS: 6.99,
  RIJVIA_4_WEEKS: 11.99,
};

/**
 * Formats a euro amount the way each site language writes it:
 * en/ar "€6.99", nl "€6,99", fr "6,99 €" (non-breaking space before the symbol).
 */
export function formatEuro(amount: number, language: string): string {
  const fixed = amount.toFixed(2);

  switch (language) {
    case "nl":
      return `€${fixed.replace(".", ",")}`;
    case "fr":
      return `${fixed.replace(".", ",")} €`;
    default:
      return `€${fixed}`;
  }
}

export function formatPlanPrice(plan: PaymentPlan, language: string): string {
  return formatEuro(PLAN_PRICE_EUR[plan], language);
}
