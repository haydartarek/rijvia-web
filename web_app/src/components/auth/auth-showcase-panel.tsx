"use client";

import Image from "next/image";
import type { LucideIcon } from "lucide-react";
import { useLanguage } from "@/contexts/language-context";

type AuthFeature = {
  icon: LucideIcon;
  label: string;
};

export function AuthShowcasePanel({
  badge,
  title,
  titleAccent,
  description,
  features,
  supportingText,
  verticalAlign = "center",
  homeLogo = false,
  hideBrandName = false,
}: {
  badge: string;
  title: string;
  titleAccent?: string;
  description: string;
  features: AuthFeature[];
  supportingText?: string;
  verticalAlign?: "center" | "start";
  homeLogo?: boolean;
  hideBrandName?: boolean;
}) {
  const { t } = useLanguage();

  return (
    <aside className="relative hidden overflow-hidden lg:flex lg:w-[42%] xl:w-[40%]">
      <div className="absolute inset-0 bg-secondary" />

      <div
        className={[
          "relative z-10 flex min-h-screen w-full flex-col gap-5 px-6 py-6 text-white xl:gap-7 xl:px-8 xl:py-8",
          verticalAlign === "start"
            ? "justify-start pt-10 xl:pt-12"
            : "justify-center",
        ].join(" ")}
      >
        <div className={homeLogo ? "px-3.5 py-3.5" : "rounded-3xl border border-white/12 bg-white/8 px-3.5 py-3.5"}>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-[124px] shrink-0 items-center justify-center">
              <Image src="/images/logo-dark.png" alt={t("app.name")} width={124} height={48} className="h-12 w-full object-contain" priority />
            </div>
            <div className="min-w-0 space-y-1">
              {!homeLogo && !hideBrandName && (
              <p className="text-[1.45rem] font-semibold tracking-tight text-white">
                {t("app.name")}
              </p>
              )}
              <p className="max-w-xs text-sm font-medium leading-[1.1rem] text-white/70">
                {t("auth.showcase_brand_caption")}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          {badge && (
          <span className="inline-flex w-fit items-center rounded-md border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white/85">
            {badge}
          </span>
          )}

          <div className="space-y-2.5">
            <p className="max-w-xl text-[2.7rem] font-semibold leading-[1.02] tracking-tight text-white xl:text-[3rem] rtl:leading-[1.3]">
              {title}
              {titleAccent ? (
                <span className="block text-white/72">{titleAccent}</span>
              ) : null}
            </p>
            <p className="max-w-lg text-sm leading-6 text-white/78 xl:text-[15px]">
              {description}
            </p>
          </div>

          <div className="grid gap-2.5 xl:grid-cols-2">
            {features.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex items-start gap-2.5 rounded-2xl border border-white/12 bg-white/8 px-3.5 py-3"
              >
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/12 text-white">
                  <Icon className="h-4 w-4" />
                </div>
                <p className="text-[13px] font-medium leading-[1.35rem] text-white/85">
                  {label}
                </p>
              </div>
            ))}
          </div>

          {supportingText ? (
            <div className="rounded-2xl border border-white/12 bg-black/15 px-3.5 py-3">
              <p className="text-[13px] font-medium leading-[1.35rem] text-white/78">
                {supportingText}
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
