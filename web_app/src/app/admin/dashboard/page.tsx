"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { apiClient, isServiceUnavailable, logApiError } from "@/lib/api";
import { useLanguage } from "@/contexts/language-context";
import { ServiceUnavailableBanner } from "@/components/ui/service-unavailable-banner";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminMetricCard from "@/components/admin/AdminMetricCard";
import Link from "@/components/localized-link";
import {
  Users,
  TrafficCone,
  ClipboardList,
  BarChart2,
  Settings,
  RefreshCw,
  Gauge,
  AlertTriangle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

type QuizDifficultyCounts = {
  EASY: number;
  MEDIUM: number;
  HARD: number;
  UNCLASSIFIED?: number;
};

interface DashboardStats {
  totalSigns: number;
  totalUsers: number;
  totalQuizQuestions: number;
  quizQuestionDifficultyCounts: QuizDifficultyCounts;
}

export function getVisibleDifficultyCounts(counts: QuizDifficultyCounts) {
  const visible: Array<readonly [keyof QuizDifficultyCounts, number]> = (
    ["EASY", "MEDIUM", "HARD"] as const
  ).map((difficulty) => [difficulty, counts[difficulty]] as const);

  if ((counts.UNCLASSIFIED ?? 0) > 0) {
    visible.push(["UNCLASSIFIED", counts.UNCLASSIFIED ?? 0]);
  }

  return visible;
}

function getRoleLabelKey(role?: string) {
  if (role === "ADMIN") return "nav.role_admin";
  if (role === "MODERATOR") return "nav.role_moderator";
  return "nav.role_member";
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function QuickActionButton({
  icon,
  label,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group flex min-w-0 items-center gap-3 rounded-2xl border border-border/60 bg-background/80 p-4 text-start shadow-sm transition-colors hover:border-primary/30 hover:bg-primary/[0.04] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
        {icon}
      </div>
      <span className="min-w-0 break-words text-sm font-semibold leading-tight text-foreground">
        {label}
      </span>
    </Link>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 bg-muted rounded-xl w-64" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-card rounded-2xl border border-border/50 h-36"
          />
        ))}
      </div>
      <div className="bg-card rounded-2xl border border-border/50 h-40" />
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [serviceUnavailable, setServiceUnavailable] = useState(false);

  const fetchDashboard = useCallback(async () => {
    try {
      setIsLoading(true);
      setServiceUnavailable(false);
      const response = await apiClient.get<DashboardStats>("/admin/dashboard");
      setData(response.data);
    } catch (err) {
      logApiError("Failed to load dashboard", err);
      if (isServiceUnavailable(err)) setServiceUnavailable(true);
      else setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (isLoading) return <LoadingSkeleton />;

  if (error) {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 space-y-3">
        <h3 className="font-semibold text-destructive">
          <AlertTriangle className="me-2 inline h-4 w-4" aria-hidden="true" />
            {t("admin.error_loading")}
        </h3>
        <p className="text-sm text-destructive">
          {error.message || t("admin.error_unexpected")}
        </p>
        <button
          onClick={fetchDashboard}
          className="flex items-center gap-2 text-sm font-semibold text-destructive hover:underline"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {t("common.retry")}
        </button>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6">
      {serviceUnavailable && (
        <ServiceUnavailableBanner onRetry={fetchDashboard} />
      )}

      <AdminPageHeader className="rounded-2xl border-s-4 border-s-primary bg-none bg-card/95 shadow-sm"
        icon={<Gauge className="h-6 w-6" />}
        title={t("admin.dashboard")}
        description={`${t("admin.welcome")}, ${user?.fullName || t("admin.system_admin")}`}
        badge={
          user?.role ? (
            <Badge className="border border-primary/20 bg-primary/10 px-3 py-1 text-sm font-bold text-primary">
              {t(getRoleLabelKey(user.role))}
            </Badge>
          ) : undefined
        }
      />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <AdminMetricCard
          className="rounded-3xl border-border/60 bg-card/95 p-5 shadow-sm"
          label={t("admin.total_users")}
          value={data?.totalUsers?.toLocaleString()}
          icon={<Users className="w-6 h-6" />}
          iconClassName="bg-primary/10 text-primary"
          valueClassName="text-primary"
          description={t("admin.total_users_desc")}
        />
        <AdminMetricCard
          className="rounded-3xl border-border/60 bg-card/95 p-5 shadow-sm"
          label={t("admin.total_signs")}
          value={data?.totalSigns?.toLocaleString()}
          icon={<TrafficCone className="w-6 h-6" />}
          iconClassName="bg-primary/10 text-primary"
          description={t("admin.total_signs_desc")}
        />
        <AdminMetricCard
          className="rounded-3xl border-border/60 bg-card/95 p-5 shadow-sm"
          label={t("admin.total_quizzes")}
          value={data?.totalQuizQuestions?.toLocaleString()}
          icon={<ClipboardList className="w-6 h-6" />}
          iconClassName="bg-primary/10 text-primary"
          description={
            data?.quizQuestionDifficultyCounts
              ? getVisibleDifficultyCounts(data.quizQuestionDifficultyCounts)
                  .map(
                    ([difficulty, count]) =>
                      `${t(`difficulty.${difficulty.toLowerCase()}`)}: ${count.toLocaleString()}`,
                  )
                  .join(" · ")
              : t("admin.total_quizzes_desc")
          }
        />
      </div>

      {/* Quick Actions */}
      <div className="rounded-3xl border border-border/60 bg-card/95 p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-foreground">
          {t("admin.quick_actions")}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <QuickActionButton
            icon={<TrafficCone className="w-5 h-5" />}
            label={t("admin.signs.title")}
            href="/admin/signs"
          />
          <QuickActionButton
            icon={<Users className="w-5 h-5" />}
            label={t("admin.manage_users")}
            href="/admin/users"
          />
          <QuickActionButton
            icon={<BarChart2 className="w-5 h-5" />}
            label={t("admin.statistics")}
            href="/admin/analytics"
          />
          <QuickActionButton
            icon={<Settings className="w-5 h-5" />}
            label={t("admin.settings")}
            href="/admin/settings"
          />
        </div>
      </div>
    </div>
  );
}
