"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { useLanguage } from "@/contexts/language-context";
import { UserSidebar } from "@/components/layout/UserSidebar";
import { cn } from "@/lib/utils";
import { useRoutePathname } from "@/hooks/use-route-pathname";

/** Sign exam results live under /exam/results: name the exam they really came from. */
function ProtectedBreadcrumb({ pathname }: { pathname: string }) {
  const params = useSearchParams();
  const { t } = useLanguage();
  const origin = pathname !== "/exam/results" ? null
    : params.has("randomSignExamId") ? { label: t("practice.random"), href: "/practice/random" }
      : params.has("signExamResultId") ? { label: t("nav.traffic_signs"), href: "/traffic-signs" }
        : null;

  if (!origin) return <Breadcrumb />;
  return (
    <Breadcrumb
      items={[{ label: t("nav.dashboard"), href: "/dashboard" }, origin, { label: t("exam.results") }]}
    />
  );
}

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = useRoutePathname();
  const isFocusedExamRoute =
    pathname === "/practice/random" ||
    pathname.startsWith("/practice/random") ||
    pathname === "/exam" ||
    /^\/exam\/\d+$/.test(pathname);
  const isPracticeHubRoute = /(?:^|\/)practice\/?$/.test(pathname);
  const isExamEntryRoute = pathname === "/exam";
  const isLearningHubRoute = isPracticeHubRoute || isExamEntryRoute;

  return (
    <div
      className={cn(
        "flex",
        isLearningHubRoute
          ? "bg-transparent"
          : "bg-background",
        !pathname.startsWith("/practice/random") && "min-h-screen",
      )}
    >
      <UserSidebar />
      <main
        className={cn(
          "flex-1 min-w-0",
          isLearningHubRoute ? "p-0" : "px-4 pb-8 lg:px-8",
          isLearningHubRoute ? "" : isFocusedExamRoute ? "pt-1 md:pt-2" : "pt-8",
        )}
      >
        {!isFocusedExamRoute && !isPracticeHubRoute ? (
          <Suspense fallback={null}>
            <ProtectedBreadcrumb pathname={pathname} />
          </Suspense>
        ) : null}
        {children}
      </main>
    </div>
  );
}
