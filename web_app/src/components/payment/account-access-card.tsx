"use client";

import { useEffect, useMemo, useState } from "react";
import { Clock3, Crown, ShieldCheck, WalletCards } from "lucide-react";

import Link from "@/components/localized-link";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";
import {
  getAccountAccess,
  type AccountAccess,
} from "@/services/paymentService";

function remainingParts(expiresAt: string, now: number) {
  const remainingMs = Math.max(0, new Date(expiresAt).getTime() - now);
  const totalHours = Math.floor(remainingMs / 3_600_000);

  return {
    days: Math.floor(totalHours / 24),
    hours: totalHours % 24,
  };
}

export function AccountAccessCard({ compact = false }: { compact?: boolean } = {}) {
  const { user } = useAuth();
  const { language, t, isRTL } = useLanguage();
  const [access, setAccess] = useState<AccountAccess | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const isStaff = user?.role === "ADMIN" || user?.role === "MODERATOR";
  const resolvedAccess = useMemo<AccountAccess | null>(
    () =>
      isStaff
        ? {
            active: true,
            status: "ACTIVE",
            plan: null,
            expiresAt: null,
            unlimited: true,
          }
        : access,
    [access, isStaff],
  );

  useEffect(() => {
    const abort = new AbortController();
    let active = true;

    if (isStaff) return () => abort.abort();

    getAccountAccess(abort.signal)
      .then((result) => {
        if (!active) return;
        setAccess(result);
        setFailed(false);
      })
      .catch((error) => {
        if (!active) return;

        const status = (error as { response?: { status?: number } }).response
          ?.status;
        if (status === 404) {
          setAccess({
            active: false,
            status: "FREE",
            plan: null,
            expiresAt: null,
          });
          setFailed(false);
          return;
        }

        setFailed(true);
      });

    return () => {
      active = false;
      abort.abort();
    };
  }, [isStaff]);

  useEffect(() => {
    if (!resolvedAccess?.expiresAt) return;

    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 60_000);

    return () => window.clearInterval(timer);
  }, [resolvedAccess?.expiresAt]);

  const expiryLabel = useMemo(() => {
    if (!resolvedAccess?.expiresAt) return "—";

    return new Intl.DateTimeFormat(`${language}-u-ca-gregory`, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Europe/Brussels",
    }).format(new Date(resolvedAccess.expiresAt));
  }, [resolvedAccess, language]);

  if (!resolvedAccess && !failed) {
    return (
      <section
        data-testid="account-access-card"
        aria-label={t("account_access.title")}
        className={
          compact
            ? "inline-flex min-h-12 max-w-full items-center rounded-2xl border border-border/60 bg-card px-3 py-2 shadow-sm"
            : "rounded-2xl border border-border/60 bg-card p-4 shadow-sm"
        }
      >
        <p className="text-sm font-semibold text-muted-foreground">
          {t("account_access.loading")}
        </p>
      </section>
    );
  }

  if (failed || !resolvedAccess) {
    return (
      <section
        data-testid="account-access-card"
        aria-label={t("account_access.title")}
        className={
          compact
            ? "inline-flex min-h-12 max-w-full items-center rounded-2xl border border-border/60 bg-card px-3 py-2 shadow-sm"
            : "rounded-2xl border border-border/60 bg-card p-4 shadow-sm"
        }
      >
        <p className="text-sm font-semibold text-muted-foreground">
          {t("account_access.unavailable")}
        </p>
      </section>
    );
  }

  const isUnlimited = Boolean(resolvedAccess.unlimited) || isStaff;
  const hasExpired = resolvedAccess.expiresAt
    ? new Date(resolvedAccess.expiresAt).getTime() <= now
    : false;
  const isPaid =
    !isUnlimited && resolvedAccess.active && Boolean(resolvedAccess.expiresAt) && !hasExpired;
  const isExpired =
    !isUnlimited && (resolvedAccess.status === "EXPIRED" || hasExpired);
  const remaining =
    isPaid && resolvedAccess.expiresAt
      ? remainingParts(resolvedAccess.expiresAt, now)
      : null;
  const planLabel =
    isUnlimited
      ? t("account_access.unlimited")
      : resolvedAccess.plan
      ? t(`payment.plan.${resolvedAccess.plan}`)
      : "—";

  const statusKey = isUnlimited
    ? "account_access.unlimited"
    : isPaid
      ? "account_access.paid"
      : isExpired
        ? "account_access.expired"
        : "account_access.free";

  if (compact) {
    const compactPrimaryLabel =
      isUnlimited
        ? t(statusKey)
        : isPaid
          ? planLabel
          : t(statusKey);

    return (
      <section
        data-testid="account-access-card"
        aria-label={t("account_access.title")}
        dir={isRTL ? "rtl" : "ltr"}
        className="flex max-w-full flex-wrap items-center gap-3 rounded-2xl border border-border/60 bg-card px-3 py-2 shadow-sm"
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          {isPaid || isUnlimited ? (
            <Crown className="h-4 w-4" aria-hidden />
          ) : (
            <WalletCards className="h-4 w-4" aria-hidden />
          )}
        </span>

        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-muted-foreground">
            {t("account_access.title")}
          </p>

          <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <span className="break-words text-sm font-semibold text-foreground">
              {compactPrimaryLabel}
            </span>

            {remaining ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
                <Clock3
                  className="h-3.5 w-3.5 text-primary"
                  aria-hidden
                />
                {t("account_access.remaining_value", remaining)}
              </span>
            ) : null}
          </div>
        </div>

        {!isUnlimited ? (
          <Button
            asChild
            size="sm"
            variant={isPaid ? "outline" : "default"}
            className="h-11"
          >
            <Link href="/#pricing">
              {t(
                isPaid
                  ? "account_access.extend"
                  : isExpired
                    ? "account_access.renew"
                    : "account_access.view_packages",
              )}
            </Link>
          </Button>
        ) : null}
      </section>
    );
  }

  return (
    <section
      data-testid="account-access-card"
      dir={isRTL ? "rtl" : "ltr"}
      className="overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm"
    >
      <div className="flex flex-col gap-3 border-b border-border/60 bg-muted/25 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            {isPaid || isUnlimited ? (
              <Crown className="h-4 w-4" aria-hidden />
            ) : (
              <WalletCards className="h-4 w-4" aria-hidden />
            )}
          </span>

          <div className="min-w-0">
            <h2 className="font-semibold text-foreground">
              {t("account_access.title")}
            </h2>
            <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
              {isUnlimited
                ? t("account_access.unlimited_hint")
                : isPaid
                  ? t("account_access.active_hint")
                  : isExpired
                    ? t("account_access.expired_hint")
                    : t("account_access.free_hint")}
            </p>
          </div>
        </div>

        <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
          {t(statusKey)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-px bg-border/60 sm:grid-cols-4">
        <div className="bg-card px-4 py-3">
          <p className="text-[11px] font-semibold text-muted-foreground">
            {t("account_access.account_type")}
          </p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            {t(statusKey)}
          </p>
        </div>

        <div className="bg-card px-4 py-3">
          <p className="text-[11px] font-semibold text-muted-foreground">
            {t("account_access.plan")}
          </p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            {planLabel}
          </p>
        </div>

        <div className="bg-card px-4 py-3">
          <p className="text-[11px] font-semibold text-muted-foreground">
            {t("account_access.remaining")}
          </p>
          <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <Clock3 className="h-3.5 w-3.5 text-primary" aria-hidden />
            {remaining
              ? t("account_access.remaining_value", remaining)
              : "—"}
          </p>
        </div>

        <div className="bg-card px-4 py-3">
          <p className="text-[11px] font-semibold text-muted-foreground">
            {t("account_access.expires")}
          </p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            {expiryLabel}
          </p>
        </div>
      </div>

      {!isUnlimited ? (
        <div className="flex justify-end px-4 py-3 sm:px-5">
          <Button asChild size="sm" variant={isPaid ? "outline" : "default"} className="h-11">
            <Link href="/#pricing">
              {t(
                isPaid
                  ? "account_access.extend"
                  : isExpired
                    ? "account_access.renew"
                    : "account_access.view_packages",
              )}
            </Link>
          </Button>
        </div>
      ) : null}
    </section>
  );
}
