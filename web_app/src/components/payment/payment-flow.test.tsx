import { act, fireEvent, render, screen } from "@testing-library/react";
import type { AnchorHTMLAttributes } from "react";
import { CheckoutSuccess } from "./checkout-success";
import { CheckoutCancel } from "./checkout-cancel";
import { PlanSelection } from "./plan-selection";
import { translateMessage } from "@/lib/messages";
import { createCheckout, getPurchaseStatus, forgetCheckoutRequest, rememberExamCheckoutResume, resumeCheckout } from "@/services/paymentService";
import { COOKIE_CONSENT_CHANGED_EVENT } from "@/lib/cookie-consent";
import { GOOGLE_ANALYTICS_ID } from "@/lib/google-analytics";

jest.mock("@/services/paymentService", () => ({
  ...jest.requireActual("@/services/paymentService"),
  createCheckout: jest.fn(), getPurchaseStatus: jest.fn(), forgetCheckoutRequest: jest.fn(), resumeCheckout: jest.fn(),
}));
const mockPush = jest.fn();
const mockReplace = jest.fn();
let mockLocale: "ar" | "nl" | "fr" | "en" = "en";
let mockAuthenticated = true;
const mockUser = { username: "payment-fixture" };
const id = "1c0c5a1b-9ab6-4f59-a9ac-31a87910fc64";
let mockQuery = `purchaseId=${id}&session_id=untrusted`;
jest.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(mockQuery) }));
jest.mock("@/hooks/use-localized-router", () => ({ useLocalizedRouter: () => ({ push: mockPush, replace: mockReplace }) }));
jest.mock("@/contexts/auth-context", () => ({ useAuth: () => ({ user: mockUser, isAuthenticated: mockAuthenticated, isLoading: false }) }));
jest.mock("@/contexts/language-context", () => ({ useLanguage: () => ({
  language: mockLocale, isRTL: mockLocale === "ar", t: (key: string, params?: Record<string, string | number>) => translateMessage(mockLocale, key, params),
}) }));
jest.mock("@/components/localized-link", () => ({ __esModule: true, default: (props: AnchorHTMLAttributes<HTMLAnchorElement>) => <a {...props} /> }));

const pending = { purchaseId: id, status: "PENDING" as const, plan: "RIJVIA_1_WEEK" as const, expiresAt: null };
const paid = { ...pending, status: "PAID" as const, paidAmountMinor: 399, paidCurrency: "EUR", expiresAt: "2026-10-01T14:00:00+02:00" };

beforeEach(() => {
  jest.useFakeTimers(); jest.clearAllMocks(); mockReplace.mockReset(); sessionStorage.clear();
  mockLocale = "en"; mockAuthenticated = true; mockQuery = `purchaseId=${id}&session_id=untrusted`;
  jest.mocked(getPurchaseStatus).mockResolvedValue(pending);
  Object.defineProperty(globalThis.crypto, "randomUUID", { configurable: true, value: jest.fn(() => "865d2812-991c-43f3-8fc5-4c09d4f9b964") });
});
afterEach(() => { jest.useRealTimers(); });

test("polls the owned purchase, ignores session_id, then displays confirmed plan and CTAs", async () => {
  jest.mocked(getPurchaseStatus).mockResolvedValueOnce(pending).mockResolvedValueOnce(paid);
  render(<CheckoutSuccess />);
  await act(async () => { await jest.advanceTimersByTimeAsync(0); });
  expect(getPurchaseStatus).toHaveBeenCalledWith(id, expect.any(AbortSignal));
  expect(screen.queryByText("Payment confirmed.")).not.toBeInTheDocument();
  await act(async () => { await jest.advanceTimersByTimeAsync(1500); });
  expect(screen.getByText("Payment confirmed.")).toBeVisible();
  expect(screen.getByText("1 week")).toBeVisible();
  expect(screen.getByRole("link", { name: "Start Training" })).toHaveAttribute("href", "/practice");
  expect(screen.getByRole("link", { name: "Start Exam Simulator" })).toHaveAttribute("href", "/exam");
  expect(forgetCheckoutRequest).toHaveBeenCalledWith(mockUser.username, "RIJVIA_1_WEEK");
  await act(async () => { await jest.advanceTimersByTimeAsync(20_000); });
  expect(getPurchaseStatus).toHaveBeenCalledTimes(2);
});

test("PAID is tracked once if analytics is accepted after confirmation", async () => {
  const gaWindow = window as unknown as Window & {
    gtag?: jest.Mock;
    [key: `ga-disable-${string}`]: boolean | undefined;
  };
  const disableKey = `ga-disable-${GOOGLE_ANALYTICS_ID}` as const;
  const originalFlag = gaWindow[disableKey];
  const originalGtag = gaWindow.gtag;
  const marker = `rijvia.ga4.purchase.${id}`;
  const gtagMock = jest.fn();

  try {
    window.localStorage.removeItem(marker);
    gaWindow[disableKey] = true;
    gaWindow.gtag = gtagMock;
    jest.mocked(getPurchaseStatus).mockResolvedValue(paid);

    render(<CheckoutSuccess />);
    await act(async () => { await jest.advanceTimersByTimeAsync(0); });
    expect(gtagMock).not.toHaveBeenCalled();

    await act(async () => {
      gaWindow[disableKey] = false;
      window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_CHANGED_EVENT));
      window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_CHANGED_EVENT));
    });
    expect(gtagMock).toHaveBeenCalledTimes(1);
    expect(gtagMock).toHaveBeenCalledWith(
      "event", "purchase",
      expect.objectContaining({ transaction_id: id, currency: "EUR", value: 3.99 }),
    );
  } finally {
    window.localStorage.removeItem(marker);
    if (originalFlag === undefined) delete gaWindow[disableKey];
    else gaWindow[disableKey] = originalFlag;
    if (originalGtag === undefined) delete gaWindow.gtag;
    else gaWindow.gtag = originalGtag;
  }
});

test("timeout is still confirming, including network failures, and stops polling", async () => {
  jest.mocked(getPurchaseStatus).mockRejectedValue(new Error("offline"));
  render(<CheckoutSuccess />);
  await act(async () => { await jest.advanceTimersByTimeAsync(15_000); });
  expect(screen.getByRole("status")).toHaveTextContent("still confirming");
  const calls = jest.mocked(getPurchaseStatus).mock.calls.length;
  await act(async () => { await jest.advanceTimersByTimeAsync(10_000); });
  expect(getPurchaseStatus).toHaveBeenCalledTimes(calls);
});

test("an untrusted session id cannot activate a missing or invalid purchase", () => {
  mockQuery = "session_id=cs_anything&purchaseId=invalid";
  render(<CheckoutSuccess />);
  expect(getPurchaseStatus).not.toHaveBeenCalled();
  expect(screen.getByRole("status")).toHaveTextContent("expired or is invalid");
  expect(screen.queryByRole("link", { name: "Start Training" })).not.toBeInTheDocument();
});

test("FAILED shows retry and never success", async () => {
  jest.mocked(getPurchaseStatus).mockResolvedValue({ ...pending, status: "FAILED" });
  render(<CheckoutSuccess />);
  await act(async () => { await jest.advanceTimersByTimeAsync(0); });
  expect(screen.getByRole("status")).toHaveTextContent("not completed");
  expect(screen.getByRole("link", { name: "Back to packages" })).toHaveAttribute("href", "/#pricing");
});

test("unmount cancels in-flight polling", async () => {
  const view = render(<CheckoutSuccess />);
  await act(async () => { await jest.advanceTimersByTimeAsync(0); });
  const signal = jest.mocked(getPurchaseStatus).mock.calls[0][1];
  view.unmount();
  expect(signal?.aborted).toBe(true);
  await act(async () => { await jest.advanceTimersByTimeAsync(20_000); });
  expect(getPurchaseStatus).toHaveBeenCalledTimes(1);
});

test("Arabic cancellation keeps RTL and returns to plan selection", () => {
  mockLocale = "ar";
  render(<CheckoutCancel />);
  expect(screen.getByRole("main")).toHaveAttribute("dir", "rtl");
  expect(screen.getByRole("link")).toHaveAttribute("href", "/#pricing");
});

test("checkout retry retains its UUID and sends the current validated locale", async () => {
  mockLocale = "fr";
  jest.mocked(createCheckout).mockRejectedValue({ response: { status: 502 } });
  render(<PlanSelection />);
  const button = screen.getAllByRole("button")[0];
  await act(async () => { fireEvent.click(button); });
  await act(async () => { fireEvent.click(button); });
  const calls = jest.mocked(createCheckout).mock.calls;
  expect(calls).toHaveLength(2);
  expect(calls[0]).toEqual(["RIJVIA_1_WEEK", expect.any(String), "fr"]);
  expect(calls[1][1]).toBe(calls[0][1]);
});

test("double click cannot start concurrent requests", async () => {
  jest.mocked(createCheckout).mockImplementation(() => new Promise(() => {}));
  render(<PlanSelection />);
  await act(async () => { fireEvent.click(screen.getAllByRole("button")[0]); fireEvent.click(screen.getAllByRole("button")[0]); });
  expect(createCheckout).toHaveBeenCalledTimes(1);
});

test("unauthenticated buyer signs in before creating a purchase", () => {
  mockAuthenticated = false;
  render(<PlanSelection />);
  fireEvent.click(screen.getAllByRole("button")[0]);
  expect(mockPush).toHaveBeenCalledWith("/login?returnUrl=%2Fplans");
  expect(createCheckout).not.toHaveBeenCalled();
});

test("a confirmed exam paywall purchase resumes the exact same exam", async () => {
  rememberExamCheckoutResume(42, id);
  jest.mocked(getPurchaseStatus).mockResolvedValue(paid);

  render(<CheckoutSuccess />);

  await act(async () => {
    await jest.advanceTimersByTimeAsync(0);
  });

  expect(mockReplace).toHaveBeenCalledWith(
    "/exam/42",
  );
});

describe.each(["ar", "nl", "fr", "en"] as const)("checkout resume locale %s", (locale) => {
  test.each([410, 423])("handles response %s without creating another checkout", async (status) => {
    mockLocale = locale;
    mockQuery = `purchaseId=${id}`;
    jest.mocked(resumeCheckout).mockRejectedValueOnce({ response: { status } });
    render(<CheckoutCancel />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: translateMessage(locale, "payment.cancel_secondary") }));
    });
    expect(resumeCheckout).toHaveBeenCalledWith(id, locale);
    expect(screen.getByRole("alert")).toHaveTextContent(translateMessage(locale, status === 410 ? "payment.expired" : "payment.checkout_error"));
    expect(createCheckout).not.toHaveBeenCalled();
  });
});
