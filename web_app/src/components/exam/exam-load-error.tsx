"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import Link from "@/components/localized-link";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/language-context";
import { useScrollToTop } from "@/hooks/use-scroll-to-top";

/** A failed load or submission inside an exam: what happened, retry, and a way out. */
export function ExamLoadError({ message, onRetry, backHref, backLabel }: {
  message: string;
  onRetry: () => void;
  backHref?: string;
  backLabel?: string;
}) {
  const { t } = useLanguage();
  useScrollToTop();

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-8">
      <div className="w-full max-w-md space-y-4 text-center">
        <AlertTriangle className="mx-auto h-12 w-12 text-destructive" aria-hidden="true" />
        <Alert variant="destructive">
          {/* The destructive red alone is too faint on the dark surface. */}
          <AlertDescription className="dark:text-red-300">{message}</AlertDescription>
        </Alert>
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <Button onClick={onRetry} className="gap-2">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t("common.retry")}
          </Button>
          {backHref && backLabel ? (
            <Button variant="outline" asChild>
              <Link href={backHref}>{backLabel}</Link>
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
