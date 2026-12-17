"use client";

import Link from "@/components/localized-link";
import { useLanguage } from "@/contexts/language-context";
import type { TrafficSignCatalogItem } from "@/lib/types";
import { resolveTrafficSignImage } from "@/lib/sign-image-resolver";
import { SignImage } from "./sign-image";
import {
  getTrafficSignGroupInfo,
  getTrafficSignName,
} from "@/lib/traffic-sign-presentation";

// ─── Component ───────────────────────────────────────────

export function TrafficSignsGrid({
  signs,
}: {
  signs: TrafficSignCatalogItem[];
}) {
  const { language } = useLanguage();
  const lang = language as "en" | "ar" | "nl" | "fr";

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
      {signs.map((sign) => {
        const name = getTrafficSignName(sign, lang);
        const { style } = getTrafficSignGroupInfo(sign);
        const routeCode = sign.routeCode ?? sign.signCode;

        return (
          <Link
            key={routeCode}
            href={`/traffic-signs/${routeCode}`}
            className="traffic-sign-card group flex h-full flex-col rounded-2xl border border-border/60 bg-card p-2 shadow-sm transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:p-3"
          >
            <div
              className={`relative aspect-[4/3] overflow-hidden rounded-xl ${style.soft}`}
            >
              <SignImage
                src={resolveTrafficSignImage(sign)}
                alt={name}
                className="object-contain p-3"
              />
            </div>

            <h3 className="mt-2 break-words px-1 text-center text-sm font-bold leading-6 text-foreground sm:text-base">
              {name}
            </h3>
          </Link>
        );
      })}
    </div>
  );
}
