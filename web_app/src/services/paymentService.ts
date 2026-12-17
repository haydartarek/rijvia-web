import { apiClient } from "@/lib/api";
import { isValidLanguage } from "@/lib/messages";
import { trackCheckoutError, trackCheckoutStarted } from "@/lib/payment-analytics";

export const PAYMENTS_ENABLED = process.env.NEXT_PUBLIC_PAYMENTS_ENABLED !== "false";

export const PAYMENT_PLANS = ["RIJVIA_1_WEEK", "RIJVIA_2_WEEKS", "RIJVIA_4_WEEKS"] as const;
export type PaymentPlan = (typeof PAYMENT_PLANS)[number];
export type PurchasablePaymentPlan = (typeof PAYMENT_PLANS)[number];
export interface PurchaseStatus {
  paidAmountMinor?: number | null;
  paidCurrency?: string | null;
  purchaseId: string;
  status: "PENDING" | "PAID" | "FAILED" | "REFUNDED";
  plan: PaymentPlan;
  expiresAt: string | null;
}

export interface AccountAccess {
  active: boolean;
  status: "FREE" | "ACTIVE" | "EXPIRED";
  plan: PaymentPlan | null;
  expiresAt: string | null;
  unlimited?: boolean;
}

export interface CheckoutResult { purchaseId: string; checkoutUrl: string }

export function navigateToCheckout(
  checkoutUrl: string,
) {
  window.location.assign(checkoutUrl);
}

export async function createCheckout(plan: PaymentPlan, clientRequestId: string, locale: string) {
  if (!PAYMENTS_ENABLED) throw new Error("Payments are disabled");
  if (!isValidLanguage(locale)) throw new Error("Unsupported checkout locale");
  try {
    const response = await apiClient.post<CheckoutResult>("/checkout", { plan, clientRequestId }, {
      headers: { "Accept-Language": locale },
    });
    if (typeof response.data.checkoutUrl === "string" && response.data.checkoutUrl.length > 0) {
      trackCheckoutStarted(plan);
    }
    return response.data;
  } catch (error) {
    const status = (error as { response?: { status?: number } }).response?.status;
    trackCheckoutError("create_checkout", status, plan);
    throw error;
  }
}

export async function getPurchaseStatus(id: string, signal?: AbortSignal) {
  const response = await apiClient.get<PurchaseStatus>(`/purchases/${encodeURIComponent(id)}/status`, undefined, {
    signal, skipAuthRedirect: true,
  });
  return response.data;
}

export async function getAccountAccess(signal?: AbortSignal) {
  const response = await apiClient.get<AccountAccess>("/account/access", undefined, {
    signal,
    skipAuthRedirect: true,
  });
  return response.data;
}

export async function resumeCheckout(id: string, locale?: string) {
  if (!PAYMENTS_ENABLED) throw new Error("Payments are disabled");
  if (!isPurchaseId(id)) {
    throw new Error("Invalid purchase ID");
  }

  try {
    const response = await apiClient.post<CheckoutResult>(
      `/purchases/${encodeURIComponent(id)}/resume${locale ? `?locale=${encodeURIComponent(locale)}` : ""}`,
      {},
    );
    return response.data;
  } catch (error) {
    const status = (error as { response?: { status?: number } }).response?.status;
    trackCheckoutError("resume_checkout", status);
    throw error;
  }
}

const key = (user: string, plan: PaymentPlan) => `rijvia.checkout.${user}.${plan}`;
const inMemoryAttempts = new Map<string, string>();

export function checkoutRequestId(user: string, plan: PaymentPlan): string {
  const storageKey = key(user, plan);
  let id = inMemoryAttempts.get(storageKey);
  try { id = sessionStorage.getItem(storageKey) || id; } catch { /* Private browsing fallback. */ }
  if (!id) id = crypto.randomUUID();
  inMemoryAttempts.set(storageKey, id);
  try { sessionStorage.setItem(storageKey, id); } catch { /* Retain the in-memory attempt. */ }
  return id;
}

export function forgetCheckoutRequest(user: string, plan: PaymentPlan) {
  const storageKey = key(user, plan);
  inMemoryAttempts.delete(storageKey);
  try { sessionStorage.removeItem(storageKey); } catch { /* Nothing persisted. */ }
}

export const isPurchaseId = (id: string | null): id is string =>
  !!id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

const EXAM_CHECKOUT_RESUME_KEY =
  "rijvia.examPaywallResume";

interface ExamCheckoutResumeRecord {
  examId?: number;
  categoryCode?: string;
  purchaseId: string;
}

export function rememberCategoryCheckoutResume(categoryCode: string, purchaseId: string) {
  if (!/^TH(?:0[1-9]|10)$/.test(categoryCode) || !isPurchaseId(purchaseId)) return;
  try {
    sessionStorage.setItem(EXAM_CHECKOUT_RESUME_KEY, JSON.stringify({ categoryCode, purchaseId }));
  } catch {
    // Checkout remains available when browser storage is unavailable.
  }
}

export function readCategoryCheckoutResume(purchaseId: string): string | null {
  if (!isPurchaseId(purchaseId)) return null;
  try {
    const raw = sessionStorage.getItem(EXAM_CHECKOUT_RESUME_KEY);
    if (!raw) return null;
    const record = JSON.parse(raw) as Partial<ExamCheckoutResumeRecord>;
    return record.purchaseId === purchaseId && typeof record.categoryCode === "string"
      && /^TH(?:0[1-9]|10)$/.test(record.categoryCode)
      ? `/exam?category=${record.categoryCode}` : null;
  } catch {
    return null;
  }
}

export function rememberExamCheckoutResume(
  examId: number,
  purchaseId: string,
) {
  if (
    !Number.isInteger(examId) ||
    examId <= 0 ||
    !isPurchaseId(purchaseId)
  ) {
    return;
  }

  const record: ExamCheckoutResumeRecord = {
    examId,
    purchaseId,
  };

  try {
    sessionStorage.setItem(
      EXAM_CHECKOUT_RESUME_KEY,
      JSON.stringify(record),
    );
  } catch {
    // Checkout itself must still be allowed if storage is unavailable.
  }
}

export function readExamCheckoutResume(
  purchaseId: string,
): number | null {
  if (!isPurchaseId(purchaseId)) return null;

  try {
    const raw =
      sessionStorage.getItem(EXAM_CHECKOUT_RESUME_KEY);

    if (!raw) return null;

    const parsed =
      JSON.parse(raw) as Partial<ExamCheckoutResumeRecord>;

    if (
      parsed.purchaseId !== purchaseId ||
      !Number.isInteger(parsed.examId) ||
      Number(parsed.examId) <= 0
    ) {
      return null;
    }

    return Number(parsed.examId);
  } catch {
    return null;
  }
}

export function forgetExamCheckoutResume(
  purchaseId?: string,
) {
  try {
    if (!purchaseId) {
      sessionStorage.removeItem(
        EXAM_CHECKOUT_RESUME_KEY,
      );
      return;
    }

    const raw =
      sessionStorage.getItem(EXAM_CHECKOUT_RESUME_KEY);

    if (!raw) return;

    const parsed =
      JSON.parse(raw) as Partial<ExamCheckoutResumeRecord>;

    if (parsed.purchaseId === purchaseId) {
      sessionStorage.removeItem(
        EXAM_CHECKOUT_RESUME_KEY,
      );
    }
  } catch {
    // Ignore unavailable or corrupted session storage.
  }
}
