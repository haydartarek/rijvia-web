"use client";

import { useRef, useState } from "react";
import { Check, Loader2, Lock } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";
import { formatPlanPrice } from "@/lib/payment-prices";
import { PlanGlyph } from "@/components/payment/plan-identity";
import {
  checkoutRequestId,
  createCheckout,
  forgetCheckoutRequest,
  navigateToCheckout,
  PAYMENTS_ENABLED,
  rememberExamCheckoutResume,
  rememberCategoryCheckoutResume,
  type PaymentPlan,
} from "@/services/paymentService";

const PAYWALL_PLANS: readonly PaymentPlan[] = [
  "RIJVIA_1_WEEK",
  "RIJVIA_2_WEEKS",
  "RIJVIA_4_WEEKS",
];

const BENEFIT_KEYS = [
  "exam.paywall.benefit.questions",
  "exam.paywall.benefit.simulator",
  "exam.paywall.benefit.weak_areas",
  "exam.paywall.benefit.languages",
] as const;

const HOW_STEPS = [
  { title: "exam.paywall.how.today_title", text: "exam.paywall.how.today_text" },
  { title: "exam.paywall.how.during_title", text: "exam.paywall.how.during_text" },
  { title: "exam.paywall.how.end_title", text: "exam.paywall.how.end_text" },
] as const;

export function FreeExamPaywall({
  open,
  examId,
  categoryCode,
  totalQuestions,
  completedQuestions,
  onOpenChange,
  onCheckoutNavigationStart,
  onCheckoutNavigationFailed,
}: {
  open: boolean;
  examId?: number;
  categoryCode?: string;
  totalQuestions: number;
  completedQuestions: number;
  onOpenChange: (open: boolean) => void;
  onCheckoutNavigationStart?: () => void;
  onCheckoutNavigationFailed?: () => void;
}) {
  const { user, isAuthenticated } = useAuth();
  const { language, t, isRTL } = useLanguage();

  const [selectedPlan, setSelectedPlan] =
    useState<PaymentPlan>("RIJVIA_1_WEEK");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitting = useRef(false);

  const safeTotalQuestions = Math.max(1, totalQuestions);
  const safeCompletedQuestions = Math.min(
    Math.max(0, completedQuestions),
    safeTotalQuestions,
  );
  const remainingQuestions = Math.max(
    0,
    safeTotalQuestions - safeCompletedQuestions,
  );
  const nextQuestionNumber = safeCompletedQuestions + 1;
  const progressPercent = Math.round(
    (safeCompletedQuestions / safeTotalQuestions) * 100,
  );

  // ── Checkout logic: unchanged ─────────────────────────────────────────
  async function continueToCheckout() {
    if (submitting.current || !PAYMENTS_ENABLED) {
      return;
    }

    if (!isAuthenticated || !user) {
      setError("payment.login_required");
      return;
    }

    submitting.current = true;
    setBusy(true);
    setError(null);

    let checkoutNavigationStarted = false;

    try {
      const requestId = checkoutRequestId(user.username, selectedPlan);

      const checkout = await createCheckout(selectedPlan, requestId, language);

      if (categoryCode) {
        rememberCategoryCheckoutResume(categoryCode, checkout.purchaseId);
      } else if (examId) {
        rememberExamCheckoutResume(examId, checkout.purchaseId);
      }

      onCheckoutNavigationStart?.();
      checkoutNavigationStarted = true;

      navigateToCheckout(checkout.checkoutUrl);
    } catch (err) {
      if (checkoutNavigationStarted) {
        onCheckoutNavigationFailed?.();
      }

      const status = (err as { response?: { status?: number } }).response
        ?.status;

      if (status === 409 || status === 410) {
        forgetCheckoutRequest(user.username, selectedPlan);
        setError("payment.expired");
      } else {
        setError("payment.checkout_error");
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  // ──────────────────────────────────────────────────────────────────────

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!busy) onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        dir={isRTL ? "rtl" : "ltr"}
        className={[
          "flex flex-col gap-0 overflow-hidden border-0 p-0",
          // Phone: full screen, so the pay bar sits on the bottom edge of the screen
          "h-[100dvh] max-h-[100dvh] w-full max-w-full rounded-none",
          // Tablet / desktop: narrow centred card, height capped on tall monitors
          "sm:h-auto sm:max-h-[min(860px,calc(100dvh-4rem))] sm:max-w-[560px] sm:rounded-3xl",
          // Large screens: two columns (plans + pay at reading start, visual + details beside)
          "lg:grid lg:h-[min(800px,calc(100dvh-4rem))] lg:max-h-[min(800px,calc(100dvh-4rem))] lg:max-w-4xl xl:max-w-[960px] lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)_auto]",
        ].join(" ")}
      >
        {/* ── Scrollable content ── */}
        {/* Phone/tablet: one scrolling column (children ordered with `order-*`).
            Large screens: this wrapper dissolves (lg:contents) and the two
            groups below become the two grid columns. */}
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain lg:contents">
          {/* Visual + details column (beside the plans on large screens) */}
          <div className="contents lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:flex lg:min-h-0 lg:flex-col lg:overflow-y-auto lg:border-s lg:border-border/60 lg:bg-[#FFF8F3]">
          {/* Hero: road illustration = exam progress */}
          <div className="order-1 relative h-[168px] shrink-0 lg:order-none overflow-hidden bg-[#FBE3D2] [@media(max-height:700px)]:h-[112px]">
            <RoadIllustration
              isRTL={isRTL}
              next={nextQuestionNumber}
              total={safeTotalQuestions}
            />

            <span className="absolute start-1/2 top-4 rounded-lg bg-white/80 px-2.5 py-1 text-sm font-bold text-[#7A3A26] ltr:-translate-x-1/2 rtl:translate-x-1/2">
              <bdi dir="ltr">
                {safeCompletedQuestions} / {safeTotalQuestions}
              </bdi>
            </span>

            <div
              role="progressbar"
              aria-label={t("exam.paywall.progress_label")}
              aria-valuemin={0}
              aria-valuemax={safeTotalQuestions}
              aria-valuenow={safeCompletedQuestions}
              className="absolute inset-x-0 bottom-0 h-1 bg-black/10"
            >
              {/* In RTL the bar fills from the right automatically */}
              <div
                className="h-full bg-primary transition-[width] duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Benefits */}
          <section className="order-4 mx-5 mt-7 rounded-2xl lg:order-none lg:mt-6 border border-border/60 bg-card p-4">
            <h3 className="mb-3 text-base font-semibold text-secondary">
              {t("exam.paywall.benefits_title")}
            </h3>
            <ul className="space-y-3">
              {BENEFIT_KEYS.map((key) => (
                <li key={key} className="flex items-start gap-2.5 text-[15px] leading-6">
                  <Check
                    className="mt-1 h-4 w-4 shrink-0 text-primary"
                    strokeWidth={3}
                    aria-hidden
                  />
                  <span>{t(key)}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* How access works — vertical timeline (line follows text direction) */}
          <section className="order-5 mx-5 mt-7 pb-7 lg:order-none">
            <h3 className="mb-4 text-base font-semibold text-secondary">
              {t("exam.paywall.how_title")}
            </h3>
            <ol className="space-y-5">
              {HOW_STEPS.map((step, i) => (
                <li key={step.title} className="relative flex gap-3.5">
                  {i < HOW_STEPS.length - 1 ? (
                    <span
                      aria-hidden
                      className="absolute -bottom-5 start-[17px] top-10 w-0.5 bg-primary/15"
                    />
                  ) : null}
                  <span
                    aria-hidden
                    className={[
                      "grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-semibold",
                      i === 0
                        ? "bg-primary text-primary-foreground"
                        : "bg-primary/10 text-primary",
                    ].join(" ")}
                  >
                    {i === 0 ? <Check className="h-4 w-4" strokeWidth={3} /> : i + 1}
                  </span>
                  <div className="pt-1">
                    <p className="text-[15px] font-bold">{t(step.title)}</p>
                    <p className="mt-0.5 text-[13px] leading-5 text-muted-foreground">
                      {t(step.text)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          </div>

          {/* Decision column: title + plans (reading start on large screens) */}
          <div className="contents lg:col-start-1 lg:row-start-1 lg:flex lg:min-h-0 lg:flex-col lg:overflow-y-auto">
          <DialogHeader
            className={[
              "order-2 px-6 pt-5 lg:order-none lg:pt-8",
              isRTL ? "text-right sm:text-right" : "text-left sm:text-left",
            ].join(" ")}
          >
            <DialogTitle className="text-2xl font-semibold leading-snug text-secondary">
              {t(categoryCode ? "category_exam.title" : "exam.paywall.title", {
                number: nextQuestionNumber,
              })}
            </DialogTitle>

            <DialogDescription
              className={[
                "text-[15px] leading-6 text-muted-foreground",
                isRTL ? "text-right" : "text-left",
              ].join(" ")}
            >
              {categoryCode
                ? t("category_exam.paywall_description")
                : t("exam.paywall.remaining", { count: remainingQuestions })}
            </DialogDescription>
          </DialogHeader>

          {/* Plans */}
          <section className="order-3 mt-5 space-y-3 px-5 lg:order-none lg:pb-6">
            <p className="sr-only">{t("exam.paywall.choose_plan")}</p>

            <div
              role="group"
              aria-label={t("exam.paywall.choose_plan")}
              className="flex flex-col gap-3 pt-1"
            >
              {PAYWALL_PLANS.map((plan) => {
                const selected = selectedPlan === plan;

                return (
                  <button
                    key={plan}
                    type="button"
                    aria-pressed={selected}
                    disabled={busy}
                    data-testid={`exam-paywall-${plan}`}
                    onClick={() => setSelectedPlan(plan)}
                    className={[
                      "relative flex min-h-[76px] w-full items-center gap-3.5 rounded-2xl px-4 py-3.5 text-start outline-none transition-[background,border-color,box-shadow,transform] duration-150 active:scale-[0.99] focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-default",
                      selected
                        ? "border-2 border-primary bg-primary/5 shadow-md"
                        : "border-[1.5px] border-border bg-card hover:border-primary/50",
                    ].join(" ")}
                  >
                    <span
                        className={[
                          "absolute -top-3 end-4 whitespace-nowrap rounded-md px-2.5 py-0.5 text-xs font-bold",
                          selected
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-secondary-foreground",
                        ].join(" ")}
                      >
                        {t(`home.pricing.badge.${plan}`)}
                      </span>

                    {/* radio */}
                    <span
                      aria-hidden
                      className={[
                        "grid h-6 w-6 shrink-0 place-items-center rounded-full transition",
                        selected
                          ? "bg-primary"
                          : "border-2 border-border bg-background",
                      ].join(" ")}
                    >
                      {selected ? (
                        <span className="h-2.5 w-2.5 rounded-full bg-primary-foreground" />
                      ) : null}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <PlanGlyph
                          plan={plan}
                          className="h-4 w-4 shrink-0 text-secondary"
                        />
                        <span className="text-[17px] font-bold text-foreground">
                          {t(`payment.plan.${plan}`)}
                        </span>
                      </span>
                      <span className="mt-0.5 block text-[13px] leading-5 text-muted-foreground">
                        {t(`home.pricing.tagline.${plan}`)}
                      </span>
                    </span>

                    <bdi
                      dir="ltr"
                      className="shrink-0 text-2xl font-semibold tabular-nums text-foreground"
                    >
                      {formatPlanPrice(plan, language)}
                    </bdi>
                  </button>
                );
              })}
            </div>
          </section>
          </div>
        </div>

        {/* ── Sticky pay bar ── */}
        <div className="shrink-0 space-y-2.5 border-t border-border/60 bg-background px-5 lg:col-start-1 lg:row-start-2 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-12px_24px_rgba(0,0,0,0.05)]">
          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-2.5 text-sm font-semibold text-destructive"
            >
              {t(error)}
            </p>
          ) : null}

          <Button
            size="lg"
            aria-busy={busy}
            className="h-14 w-full gap-2.5 rounded-md text-base font-semibold shadow-lg transition-transform active:scale-[0.98]"
            disabled={busy || !PAYMENTS_ENABLED}
            onClick={() => void continueToCheckout()}
          >
            {busy ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                <span>{t("payment.opening")}</span>
              </>
            ) : (
              <>
                <span>
                  {t(
                    categoryCode ? "category_exam.continue" : "exam.paywall.continue",
                    { number: nextQuestionNumber },
                  )}
                </span>
                <span aria-hidden className="h-5 w-px bg-primary-foreground/40" />
                <bdi dir="ltr" className="tabular-nums">
                  {formatPlanPrice(selectedPlan, language)}
                </bdi>
              </>
            )}
          </Button>

          <p className="flex items-center justify-center gap-1.5 text-center text-xs font-medium text-muted-foreground">
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>{t("exam.paywall.trust")}</span>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Road scene. The car always starts where reading starts:
 * RTL → car on the right driving left; LTR → scene mirrored.
 * Numbers are drawn outside the mirror so they never flip.
 */
function RoadIllustration({
  isRTL,
  next,
  total,
}: {
  isRTL: boolean;
  next: number;
  total: number;
}) {
  const x = (v: number) => (isRTL ? v : 390 - v);

  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 390 168"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden
      className="block h-full w-full"
    >
      <g transform={isRTL ? undefined : "translate(390 0) scale(-1 1)"}>
        <circle cx="150" cy="48" r="24" fill="#F7C7A3" />
        <path d="M0 92 C 80 70, 160 78, 230 88 C 300 98, 350 74, 390 82 L390 168 L0 168 Z" fill="#EDB99A" />
        <path d="M0 112 C 100 98, 200 110, 280 106 C 330 104, 360 98, 390 102 L390 168 L0 168 Z" fill="#E39E7C" />
        <path d="M0 132 C 120 124, 260 130, 390 126 L390 168 L0 168 Z" fill="#F4D3BD" />
        <path d="M400 148 C 320 138, 260 158, 190 147 S 70 130, 28 140" fill="none" stroke="#2A3743" strokeWidth="26" />
        <path d="M400 148 C 320 138, 260 158, 190 147 S 70 130, 28 140" fill="none" stroke="#FFFCF8" strokeWidth="2" strokeDasharray="8 8" />
        {/* finish flag */}
        <line x1="40" y1="132" x2="40" y2="96" stroke="#2A3743" strokeWidth="3" strokeLinecap="round" />
        <path d="M40 96 h22 v14 h-22 z" fill="#FFFCF8" stroke="#2A3743" strokeWidth="2" />
        <path d="M40 96 h7.3 v7 h-7.3 z M54.6 96 h7.4 v7 h-7.4 z M47.3 103 h7.3 v7 h-7.3 z" fill="#2A3743" />
        {/* "you are here" sign */}
        <line x1="262" y1="144" x2="262" y2="112" stroke="#2A3743" strokeWidth="3" strokeLinecap="round" />
        <circle cx="262" cy="99" r="15" fill="#FFFCF8" stroke="currentColor" strokeWidth="4" className="text-primary" />
        {/* car */}
        <g transform="translate(316 144) rotate(4)" className="text-primary">
          <rect x="-22" y="-11" width="44" height="22" rx="8" fill="currentColor" />
          <rect x="-14" y="-7" width="12" height="14" rx="3" fill="#FFE9DC" />
          <rect x="12" y="-8" width="6" height="16" rx="2" fill="#000" opacity="0.25" />
        </g>
      </g>
      {/* numbers — never mirrored */}
      <text x={x(51)} y="88" textAnchor="middle" fontSize="13" fontWeight="800" fill="#2A3743">
        {total}
      </text>
      <text x={x(262)} y="104" textAnchor="middle" fontSize="14" fontWeight="800" fill="#1D2731">
        {next}
      </text>
    </svg>
  );
}
