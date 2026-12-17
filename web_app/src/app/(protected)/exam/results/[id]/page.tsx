"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useLanguage } from "@/contexts/language-context";
import apiClient, { isServiceUnavailable, logApiError } from "@/lib/api";
import { ServiceUnavailableBanner } from "@/components/ui/service-unavailable-banner";
import { ExamResultView, type ExamResults } from "@/components/results/exam-result-view";
import { toast } from "sonner";
import { ExamLoadError } from "@/components/exam/exam-load-error";
import { PageLoading } from "@/components/ui/page-loading";

export default function ExamResultsPage() {
  const params = useParams();
  const { t } = useLanguage();
  const paramIdRaw = (params as Record<string, string | string[] | undefined>)
    .id;
  const paramId = Array.isArray(paramIdRaw) ? paramIdRaw[0] : paramIdRaw;
  const fromParam = paramId ? parseInt(paramId, 10) : NaN;

  const fromStorage = useMemo(() => {
    if (typeof window === "undefined") return NaN;
    try {
      const raw = localStorage.getItem("current_exam");
      if (!raw) return NaN;
      const parsed = JSON.parse(raw);
      return typeof parsed?.examId === "number" ? parsed.examId : NaN;
    } catch {
      return NaN;
    }
  }, []);

  const examId = Number.isFinite(fromParam) ? fromParam : fromStorage;
  const [results, setResults] = useState<ExamResults | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [serviceUnavailable, setServiceUnavailable] = useState(false);
  const [fetchKey, setFetchKey] = useState(0);
  useEffect(() => {
    if (!Number.isFinite(examId) || examId <= 0) {
      setIsLoading(false);
      setError(t("exam.results_invalid"));
      return;
    }

    const fetchResults = async () => {
      try {
        setIsLoading(true);
        const response = await apiClient.get<ExamResults>(
          `/exams/simulations/${examId}/results`,
        );
        setResults(response.data);
        setError(null);
      } catch (err) {
        logApiError("Failed to fetch results", err);
        if (isServiceUnavailable(err)) {
          setServiceUnavailable(true);
        } else {
          const message = t("exam.results_load_failed");
          setError(message);
          toast.error(message);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchResults();
  }, [examId, fetchKey, t]);

  if (isLoading) {
    return <PageLoading message={t("exam.results_loading")} />;
  }

  if (serviceUnavailable) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <ServiceUnavailableBanner
          onRetry={() => {
            setServiceUnavailable(false);
            setFetchKey((current) => current + 1);
          }}
          className="max-w-md"
        />
      </div>
    );
  }

  if (error || !results) {
    return (
      <ExamLoadError
        message={error || t("exam.results_not_found")}
        onRetry={() => {
          setError(null);
          setFetchKey((current) => current + 1);
        }}
        backHref="/exam"
        backLabel={t("exam.session_ended_action")}
      />
    );
  }

  return <ExamResultView results={results} />;
}
