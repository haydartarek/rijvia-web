"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "@/components/localized-link";
import { useLanguage } from "@/contexts/language-context";
import apiClient, { isServiceUnavailable, logApiError } from "@/lib/api";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AdminSectionCard from "@/components/admin/AdminSectionCard";
import AdminMetricCard from "@/components/admin/AdminMetricCard";
import { ServiceUnavailableBanner } from "@/components/ui/service-unavailable-banner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  RefreshCw,
  Users,
  TrafficCone,
  GraduationCap,
  TrendingUp,
  X,
  AlertTriangle,
  ClipboardList,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SIGN_CATEGORY_LABELS } from "@/lib/admin-sign-labels";
import {
  type AdminExamSummary,
  type AdminLearningPage,
  type StudentLearningSummary,
  examTypeKey,
} from "@/lib/admin-learning";

type DashboardStats = {
  totalUsers: number;
  activeUsers: number;
  adminUsers: number;
  moderatorUsers: number;
  totalSigns: number;
  totalQuizAttempts: number;
  totalSignQuestions: number;
  totalSignPracticeSessions: number;
  totalSignExamAttempts: number;
  totalPassedSignExamResults: number;
  totalRandomSignExamAttempts: number;
  totalPassedRandomSignExamResults: number;
};
type QuizStats = {
  averageScore: number;
  totalCompleted: number;
  totalPassed: number;
  passRate: number;
};
type CategoryStat = {
  categoryId: number;
  categoryCode: string;
  categoryName: string;
  totalAttempted: number;
  totalCorrect: number;
  avgAccuracy: number;
  userCount: number;
};
// ─── Sub-components ────────────────────────────────────────────────────

function formatDuration(seconds: number | null): string {
  if (!seconds) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function RoleBar({
  label,
  count,
  total,
  colorClass,
}: {
  label: string;
  count: number;
  total: number;
  colorClass: string;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-foreground">{label}</span>
        <span className="font-bold text-foreground">
          {count}{" "}
          <span className="text-muted-foreground font-normal">({pct}%)</span>
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={`h-2 rounded-full transition-[width] duration-500 ${colorClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function MiniStat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <div className="rounded-xl border border-border/50 bg-muted/30 px-4 py-3 space-y-0.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("text-xl font-semibold", accent ?? "text-foreground")}>
        {value}
      </p>
    </div>
  );
}

function LoadingPlaceholder() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-12 animate-pulse rounded-xl bg-muted" />
      ))}
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────

export default function AdminAnalyticsPage() {
  const { t, language } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [quizStats, setQuizStats] = useState<QuizStats | null>(null);
  const [categoryStats, setCategoryStats] = useState<CategoryStat[]>([]);
  const [theoryCategoryNames, setTheoryCategoryNames] = useState<
    Record<string, Record<string, string>>
  >({});
  const [recentExams, setRecentExams] = useState<AdminLearningPage<AdminExamSummary> | null>(null);
  const [students, setStudents] = useState<AdminLearningPage<StudentLearningSummary> | null>(null);
  const [examPage, setExamPage] = useState(0);
  const [serviceUnavailable, setServiceUnavailable] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashRes, quizRes, catRes, examRes, studentRes, namesRes] = await Promise.allSettled([
        apiClient.get<DashboardStats>("/admin/dashboard"),
        apiClient.get<QuizStats>("/admin/analytics/quiz-stats"),
        apiClient.get<CategoryStat[]>("/admin/analytics/category-stats"),
        apiClient.get<AdminLearningPage<AdminExamSummary>>("/admin/learning/exams", { page: examPage, size: 20 }),
        apiClient.get<AdminLearningPage<StudentLearningSummary>>("/admin/learning/users", { page: 0, size: 10 }),
        apiClient.get<
          { code: string; nameEn?: string; nameAr?: string; nameNl?: string; nameFr?: string }[]
        >("/admin/quiz/categories"),
      ]);
      if (namesRes.status === "fulfilled" && Array.isArray(namesRes.value.data)) {
        setTheoryCategoryNames(
          Object.fromEntries(
            namesRes.value.data.map((c) => [
              c.code,
              { en: c.nameEn ?? "", ar: c.nameAr ?? "", nl: c.nameNl ?? "", fr: c.nameFr ?? "" },
            ]),
          ),
        );
      }
      if (dashRes.status === "fulfilled") setStats(dashRes.value.data);
      if (quizRes.status === "fulfilled") setQuizStats(quizRes.value.data);
      if (catRes.status === "fulfilled") {
        const data = catRes.value.data;
        setCategoryStats(Array.isArray(data) ? data : []);
      }
      if (examRes.status === "fulfilled") setRecentExams(examRes.value.data);
      if (studentRes.status === "fulfilled") setStudents(studentRes.value.data);
      if (dashRes.status === "rejected")
        setError(t("admin.analytics.fetch_error"));
    } catch (e: unknown) {
      logApiError("Analytics fetch error", e);
      if (isServiceUnavailable(e)) setServiceUnavailable(true);
      else setError(t("admin.analytics.fetch_error"));
    } finally {
      setLoading(false);
    }
  }, [examPage, t]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return (
    <div className="space-y-6">
      {serviceUnavailable && <ServiceUnavailableBanner onRetry={fetchAll} />}

      <AdminPageHeader
        icon={<TrendingUp className="h-6 w-6" />}
        title={t("admin.analytics.title")}
        description={t("admin.analytics.description")}
        actions={
          <Button
            variant="outline"
            onClick={fetchAll}
            disabled={loading}
            className="gap-2 hover:bg-primary/5 hover:border-primary/30 transition"
          >
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
            {loading ? t("common.loading") : t("admin.analytics.refresh")}
          </Button>
        }
      />

      {/* Error Banner */}
      {error && (
        <div className="flex items-center justify-between rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </span>
          <button
            onClick={() => setError(null)}
            className="ms-3 hover:opacity-70 transition-opacity"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Overview Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminMetricCard
          icon={<Users className="w-5 h-5" />}
          label={t("admin.analytics.total_users")}
          value={stats?.totalUsers}
          description={
            stats ? `${stats.activeUsers} ${t("admin.analytics.active")}` : undefined
          }
          loading={loading}
          iconClassName="bg-primary/10 text-primary"
        />
        <AdminMetricCard
          icon={<TrafficCone className="w-5 h-5" />}
          label={t("admin.analytics.total_signs")}
          value={stats?.totalSigns}
          loading={loading}
          iconClassName="bg-primary/10 text-primary"
        />
        <AdminMetricCard
          icon={<GraduationCap className="w-5 h-5" />}
          label={t("admin.analytics.total_exams")}
          value={recentExams?.total}
          loading={loading}
          iconClassName="bg-primary/10 text-primary"
        />
        <AdminMetricCard
          icon={<TrendingUp className="w-5 h-5" />}
          label={t("admin.analytics.pass_rate")}
          value={quizStats ? `${quizStats.passRate}%` : undefined}
          loading={loading}
          iconClassName={
            quizStats && quizStats.passRate >= 50
              ? "bg-green-500/10 text-green-600"
              : "bg-amber-500/10 text-amber-600"
          }
        />
      </div>

      {stats && (
        <AdminSectionCard title={t("admin.analytics.sign_activity")}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
            <MiniStat
              label={t("admin.analytics.total_sign_questions")}
              value={String(stats.totalSignQuestions ?? 0)}
              accent="text-primary"
            />
            <MiniStat
              label={t("admin.analytics.total_sign_practice_sessions")}
              value={String(stats.totalSignPracticeSessions ?? 0)}
              accent="text-amber-600"
            />
            <MiniStat
              label={t("admin.analytics.total_sign_exam_attempts")}
              value={String(stats.totalSignExamAttempts ?? 0)}
              accent="text-secondary"
            />
            <MiniStat
              label={t("admin.analytics.total_passed_sign_exam_results")}
              value={String(stats.totalPassedSignExamResults ?? 0)}
              accent="text-green-600"
            />
            <MiniStat
              label={t("admin.analytics.total_random_sign_exam_attempts")}
              value={String(stats.totalRandomSignExamAttempts ?? 0)}
              accent="text-orange-600"
            />
            <MiniStat
              label={t("admin.analytics.total_passed_random_sign_exam_results")}
              value={String(stats.totalPassedRandomSignExamResults ?? 0)}
              accent="text-emerald-600"
            />
          </div>
        </AdminSectionCard>
      )}

      {/* Role Distribution */}
      {stats && (
        <AdminSectionCard title={t("admin.analytics.user_roles")}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <RoleBar
              label={t("admin.analytics.role_user")}
              count={stats.totalUsers - stats.adminUsers - stats.moderatorUsers}
              total={stats.totalUsers}
              colorClass="bg-muted-foreground"
            />
            <RoleBar
              label={t("admin.analytics.role_moderator")}
              count={stats.moderatorUsers}
              total={stats.totalUsers}
              colorClass="bg-primary"
            />
            <RoleBar
              label={t("admin.analytics.role_admin")}
              count={stats.adminUsers}
              total={stats.totalUsers}
              colorClass="bg-foreground"
            />
          </div>
        </AdminSectionCard>
      )}

      {/* Quiz & Category Performance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <AdminSectionCard title={t("admin.analytics.quiz_performance")}>
          {loading ? (
            <LoadingPlaceholder />
          ) : quizStats ? (
            <div className="grid grid-cols-2 gap-3">
              <MiniStat
                label={t("admin.analytics.avg_score")}
                value={`${quizStats.averageScore}%`}
                accent="text-primary"
              />
              <MiniStat
                label={t("admin.analytics.pass_rate")}
                value={`${quizStats.passRate}%`}
                accent="text-green-600"
              />
              <MiniStat
                label={t("admin.analytics.total_completed")}
                value={String(quizStats.totalCompleted)}
              />
              <MiniStat
                label={t("admin.analytics.total_passed_count")}
                value={String(quizStats.totalPassed)}
              />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">
              {t("admin.analytics.no_data")}
            </p>
          )}
        </AdminSectionCard>

        <AdminSectionCard title={t("admin.analytics.category_performance")}>
          {loading ? (
            <LoadingPlaceholder />
          ) : categoryStats.length > 0 ? (
            <div className="space-y-2 max-h-72 overflow-y-auto pe-1" tabIndex={0} role="region" aria-label={t("admin.analytics.category_performance")}>
              {[...categoryStats]
                .sort((a, b) => b.avgAccuracy - a.avgAccuracy)
                .map((cat) => (
                  <div
                    key={cat.categoryId}
                    className="flex items-center justify-between rounded-xl bg-muted/30 border border-border/30 px-3 py-2.5"
                  >
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-semibold text-foreground truncate block">
                        {SIGN_CATEGORY_LABELS[cat.categoryCode]?.[language] ||
                          theoryCategoryNames[cat.categoryCode]?.[language] ||
                          cat.categoryName ||
                          t("common.not_available")}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {cat.totalCorrect}/{cat.totalAttempted}{" "}
                        {t("admin.analytics.correct")} •{" "}
                        {cat.userCount} {t("admin.analytics.users_label")}
                      </span>
                    </div>
                    <Badge
                      className={cn(
                        "ms-3 flex-shrink-0 border-0 text-xs font-bold",
                        cat.avgAccuracy >= 70
                          ? "bg-green-500/10 text-green-600"
                          : cat.avgAccuracy >= 50
                            ? "bg-amber-500/10 text-amber-600"
                            : "bg-destructive/10 text-destructive",
                      )}
                    >
                      {cat.avgAccuracy.toFixed(1)}%
                    </Badge>
                  </div>
                ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">
              {t("admin.analytics.no_category_data")}
            </p>
          )}
        </AdminSectionCard>
      </div>

      <AdminSectionCard title={t("admin.learning.students_title")}>
        {students && students.items.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {students.items.map((student) => (
              <Link
                key={student.userId}
                href={`/admin/users/${student.userId}/learning`}
                className="grid gap-2 rounded-xl border border-border/50 p-4 transition-colors hover:bg-muted/30 sm:grid-cols-[minmax(0,1fr)_auto]"
              >
                <div className="min-w-0">
                  <p className="truncate font-bold text-foreground">
                    {student.displayName || student.username}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{student.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{student.totalCompletedExams}</Badge>
                  <Badge variant="outline">
                    {student.latestExamScore == null ? "—" : `${Math.round(student.latestExamScore)}%`}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-muted-foreground">{t("admin.learning.no_data")}</p>
        )}
      </AdminSectionCard>

      {/* Recent Exams Table */}
      <AdminSectionCard title={t("admin.analytics.recent_exams")}>
        {loading ? (
          <LoadingPlaceholder />
        ) : recentExams && recentExams.items.length > 0 ? (
          <div className="space-y-3">
          <div className="overflow-x-auto rounded-xl border border-border/40">
            <table className="min-w-full text-sm">
              <thead className="bg-muted/50 border-b border-border/40">
                <tr className="text-xs  text-muted-foreground">
                  <th className="px-4 py-3 text-left font-semibold">
                    {t("admin.analytics.exam_user")}
                  </th>
                  <th className="px-4 py-3 text-left font-semibold">
                    {t("admin.learning.exam_type")}
                  </th>
                  <th className="px-4 py-3 text-left font-semibold">
                    {t("admin.analytics.exam_score")}
                  </th>
                  <th className="px-4 py-3 text-left font-semibold">
                    {t("admin.analytics.exam_result")}
                  </th>
                  <th className="px-4 py-3 text-left font-semibold">
                    {t("admin.analytics.exam_duration")}
                  </th>
                  <th className="px-4 py-3 text-left font-semibold">
                    {t("admin.analytics.exam_date")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {recentExams.items.map((exam) => (
                  <tr
                    key={exam.examId}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <Link href={`/admin/users/${exam.userId}/learning`} className="font-semibold text-primary hover:underline">
                        {exam.username || "-"}
                      </Link>
                      {exam.displayName && (
                        <span className="text-xs text-muted-foreground ms-1.5">
                          ({exam.displayName})
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/admin/users/${exam.userId}/learning/exams/${exam.examType}/${exam.examId}`} className="font-semibold text-primary hover:underline">
                        {t(examTypeKey(exam.examType))}{exam.subjectCode ? ` · ${exam.subjectCode}` : ""}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-semibold text-foreground">
                      {exam.correctAnswers}/{exam.totalQuestions}
                      {exam.scorePercentage != null && (
                        <span className="text-xs text-muted-foreground ms-1">
                          ({Math.round(exam.scorePercentage)}%)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        className={cn(
                          "text-xs font-semibold border-0",
                          exam.passed
                            ? "bg-green-500/10 text-green-600"
                            : "bg-destructive/10 text-destructive",
                        )}
                      >
                        {exam.passed
                          ? t("exam.passed")
                          : t("exam.failed")}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground font-mono">
                      {formatDuration(exam.durationSeconds)}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {exam.completedAt
                        ? new Date(exam.completedAt).toLocaleDateString(
                            `${language}-u-ca-gregory`,
                            {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            },
                          )
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-end gap-2">
            <Button size="sm" variant="outline" disabled={examPage === 0} onClick={() => setExamPage((value) => Math.max(0, value - 1))}>{t("common.back_previous")}</Button>
            <span className="text-xs text-muted-foreground">{examPage + 1} / {Math.max(1, recentExams.totalPages)}</span>
            <Button size="sm" variant="outline" disabled={examPage + 1 >= recentExams.totalPages} onClick={() => setExamPage((value) => value + 1)}>{t("admin.learning.next")}</Button>
          </div>
          </div>
        ) : (
          <div className="text-center py-12 space-y-2">
            <ClipboardList className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">
              {t("admin.analytics.no_exams")}
            </p>
          </div>
        )}
      </AdminSectionCard>
    </div>
  );
}
