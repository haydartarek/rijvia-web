"use client";

import Image from "next/image";
import Link from "@/components/localized-link";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/language-context";
import { useAuth } from "@/contexts/auth-context";
import { ROUTES } from "@/lib/constants";

const CTA_CLASS =
  "h-12 w-full rounded-xl px-7 text-sm font-bold shadow-none transition sm:w-auto";

function CtaSkeleton() {
  return (
    <>
      <div className="h-12 w-full animate-pulse rounded-xl bg-muted sm:w-44" />
    </>
  );
}

function GuestCtas({
  secondary,
}: {
  secondary: string;
}) {
  return (
    <>
      <Button size="lg" className={CTA_CLASS} asChild>
        <Link href="/exam">{secondary}</Link>
      </Button>

    </>
  );
}

function MemberCtas({
  secondary,
}: {
  secondary: string;
}) {
  return (
    <>
      <Button size="lg" className={`${CTA_CLASS} h-14 px-9 text-base sm:min-w-[220px]`} asChild>
        <Link href={ROUTES.EXAM}>{secondary}</Link>
      </Button>
    </>
  );
}

export function HeroSection() {
  const { t } = useLanguage();
  const { isLoading, isAuthenticated } = useAuth();

  const headline = t("home.hero.headline").replace(
    /^RijVia\s*\|\s*/i,
    "",
  );

  return (
    <section className="relative isolate overflow-hidden border-b border-border/60 bg-background py-12 sm:py-16 lg:py-20 xl:py-24">
      <div
        className="pointer-events-none absolute inset-0 -z-20"
        style={{
          backgroundColor: "hsl(var(--secondary))",
          opacity: 0.06,
        }}
        aria-hidden="true"
      />


      <div className="rv-container">
        <div className="mx-auto flex max-w-5xl flex-col items-center text-center">
          <span className="relative block aspect-[3/1] w-64 max-w-full sm:w-80 lg:w-96">
            <Image
              src="/images/logo.png"
              alt="RijVia"
              fill
              sizes="(min-width: 1024px) 384px, 320px"
              className="object-contain dark:hidden"
              priority
            />
            <Image
              src="/images/logo-dark.png"
              alt="RijVia"
              fill
              sizes="(min-width: 1024px) 384px, 320px"
              className="hidden object-contain dark:block"
              priority
            />
          </span>

            <h1 className="mt-6 max-w-4xl text-balance text-[clamp(2.1rem,5vw,4.35rem)] font-semibold leading-[1.08] tracking-normal text-foreground">
            {headline}{" "}
            <span className="text-primary">
            {t("home.hero.headline_highlight")}
            </span>
            </h1>

            <p className="mt-5 max-w-3xl text-pretty text-base font-bold leading-7 text-foreground/70 sm:mt-6 sm:text-lg sm:leading-8">
            {t("home.hero.lead")}
            </p>

          <div className="mt-8 flex w-full max-w-xl flex-col justify-center gap-3 sm:w-auto sm:max-w-none sm:flex-row sm:items-center">
            {isLoading ? (
              <CtaSkeleton />
            ) : isAuthenticated ? (
              <MemberCtas
                secondary={t("home.hero.cta_secondary")}
              />
            ) : (
              <GuestCtas
                secondary={t("home.hero.cta_guest_secondary")}
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
