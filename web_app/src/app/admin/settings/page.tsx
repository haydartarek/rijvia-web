"use client";

import { useEffect, useState, useCallback } from "react";
import { useLanguage } from "@/contexts/language-context";
import apiClient, { isServiceUnavailable, logApiError } from "@/lib/api";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { API_ENDPOINTS, EXAM_RULES } from "@/lib/constants";
import { AdminLoadError } from "@/components/admin/AdminLoadError";
import { ServiceUnavailableBanner } from "@/components/ui/service-unavailable-banner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  Globe,
  ClipboardList,
  Lock,
  Save,
  RotateCcw,
  CheckCircle2,
  X,
  Settings2,
  Info,
  AlertTriangle,
  Timer,
  HelpCircle,
  Percent,
} from "lucide-react";

// ─── Types ─────────────────────────────────────────────

type SettingsModel = {
  siteName: string;
  defaultLanguage: "en" | "ar" | "nl" | "fr";
  maintenanceMode: boolean;
  allowRegistrations: boolean;
  examQuestions: number;
  examDurationMinutes: number;
  passingScorePercent: number;
  siteNameEditable: boolean;
  examSettingsEditable: boolean;
};

const DEFAULTS: SettingsModel = {
  siteName: "RijVia",
  defaultLanguage: "en",
  maintenanceMode: false,
  allowRegistrations: true,
  examQuestions: EXAM_RULES.TOTAL_QUESTIONS,
  examDurationMinutes: EXAM_RULES.DURATION_MINUTES,
  passingScorePercent: EXAM_RULES.PASS_PERCENTAGE,
  siteNameEditable: false,
  examSettingsEditable: false,
};

// ─── Section Header ────────────────────────────────────

function SectionHeader({
  icon,
  title,
  color = "bg-primary/10 text-primary",
}: {
  icon: React.ReactNode;
  title: string;
  color?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}
      >
        {icon}
      </div>
      <CardTitle className="text-base font-semibold">{title}</CardTitle>
    </div>
  );
}

// ─── Field ─────────────────────────────────────────────

function Field({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={htmlFor}
        className="block text-sm font-semibold text-foreground"
      >
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

// ─── Toggle ────────────────────────────────────────────

function Toggle({
  label,
  description,
  value,
  onChange,
  danger,
}: {
  label: string;
  description: string;
  value: boolean;
  onChange: (v: boolean) => void;
  danger?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 rounded-2xl border p-4 transition",
        danger && value
          ? "border-destructive/40 bg-destructive/5"
          : "border-border/50 hover:border-border",
      )}
    >
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground leading-none">
          {label}
        </p>
        <p className="text-xs text-muted-foreground mt-1 leading-snug">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        dir="ltr"
        aria-label={label}
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={cn(
          "relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30",
          value ? (danger ? "bg-destructive" : "bg-green-500") : "bg-muted",
        )}
      >
        <span
          className={cn(
            "inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200",
            value ? "translate-x-6" : "translate-x-1",
          )}
        />
      </button>
    </div>
  );
}

// ─── Loading Skeleton ──────────────────────────────────

function LoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-36 rounded-3xl bg-muted" />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-52 rounded-2xl bg-muted" />
        <div className="h-52 rounded-2xl bg-muted" />
      </div>
      <div className="h-64 rounded-2xl bg-muted" />
      <div className="h-12 rounded-2xl bg-muted" />
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────

export default function AdminSettingsPage() {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [serviceUnavailable, setServiceUnavailable] = useState(false);
  const [settings, setSettings] = useState<SettingsModel>(DEFAULTS);
  const [savedSettings, setSavedSettings] = useState<SettingsModel | null>(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    setServiceUnavailable(false);
    try {
      const response = await apiClient.get<SettingsModel>(
        API_ENDPOINTS.ADMIN.SETTINGS,
      );
      const loaded = { ...DEFAULTS, ...response.data };
      setSettings(loaded);
      setSavedSettings(loaded);
    } catch (err) {
      logApiError("[AdminSettings] load", err);
      if (isServiceUnavailable(err)) {
        setServiceUnavailable(true);
      } else {
        setError(t("admin.settings_page.load_error"));
      }
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const saveSettings = async () => {
    setSaving(true);
    setSuccess(null);
    setError(null);
    try {
      const response = await apiClient.put<SettingsModel>(
        API_ENDPOINTS.ADMIN.SETTINGS,
        settings,
      );
      const saved = { ...DEFAULTS, ...response.data };
      setSettings(saved);
      setSavedSettings(saved);
      setSuccess(t("admin.settings_page.save_success"));
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      logApiError("[AdminSettings] save", err);
      if (isServiceUnavailable(err)) {
        setServiceUnavailable(true);
      } else {
        setError(t("admin.settings_page.save_error"));
      }
    } finally {
      setSaving(false);
    }
  };

  const resetSettings = () => {
    if (!savedSettings) return;
    setSettings(savedSettings);
    setSuccess(t("admin.settings_page.reset_success"));
    setTimeout(() => setSuccess(null), 3000);
  };

  const update = <K extends keyof SettingsModel>(
    key: K,
    value: SettingsModel[K],
  ) => setSettings((prev) => ({ ...prev, [key]: value }));

  const inputClass =
    "w-full rounded-xl border border-border/50 bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition";

  const scoreColor =
    settings.passingScorePercent >= 80
      ? "bg-green-500/10 text-green-600 border-green-500/30"
      : settings.passingScorePercent >= 65
        ? "bg-amber-500/10 text-amber-600 border-amber-500/30"
        : "bg-destructive/10 text-destructive border-destructive/30";

  if (loading) return <LoadingSkeleton />;

  // Without the stored values the form would show defaults, and Save would
  // write those defaults over the real settings.
  if (!savedSettings) {
    return serviceUnavailable ? (
      <ServiceUnavailableBanner onRetry={loadSettings} />
    ) : (
      <AdminLoadError
        message={t("admin.settings_page.load_error")}
        onRetry={loadSettings}
      />
    );
  }

  return (
    <div className="space-y-6">
      {serviceUnavailable && (
        <ServiceUnavailableBanner onRetry={loadSettings} />
      )}

      <AdminPageHeader
        icon={<Settings2 className="h-6 w-6" />}
        title={t("admin.settings_page.title")}
        description={t("admin.settings_page.description")}
        metrics={[
          {
            label: t("admin.settings_page.summary_questions"),
            value: settings.examQuestions,
            icon: <HelpCircle className="h-4 w-4" />,
            tone: "primary",
          },
          {
            label: t("admin.settings_page.summary_duration"),
            value: t("admin.settings_page.duration_value").replace(
              "{value}",
              String(settings.examDurationMinutes),
            ),
            icon: <Timer className="h-4 w-4" />,
          },
          {
            label: t("admin.settings_page.summary_pass_score"),
            value: `${settings.passingScorePercent}%`,
            icon: <Percent className="h-4 w-4" />,
            tone:
              settings.passingScorePercent >= 80
                ? "success"
                : settings.passingScorePercent >= 65
                  ? "warning"
                  : "danger",
          },
        ]}
      />

      {/* ── Action Bar ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {settings.maintenanceMode && (
            <Badge variant="destructive" className="gap-1.5 px-3 py-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              {t("admin.settings_page.maintenance_badge")}
            </Badge>
          )}
          {!settings.allowRegistrations && (
            <Badge
              variant="outline"
              className="gap-1.5 px-3 py-1 border-amber-500/30 text-amber-600 bg-amber-500/5"
            >
              <Lock className="w-3.5 h-3.5" />
              {t("admin.settings_page.registration_badge")}
            </Badge>
          )}
        </div>
        <div className="flex w-full flex-col gap-2 sm:ms-auto sm:w-auto sm:flex-row">
          <Button
            variant="outline"
            onClick={resetSettings}
            disabled={saving || !savedSettings}
            className="w-full gap-2 rounded-xl sm:w-auto"
          >
            <RotateCcw className="w-4 h-4" />
            {t("admin.settings_page.reset")}
          </Button>
          <Button
            onClick={saveSettings}
            disabled={saving}
            className="w-full gap-2 rounded-xl shadow-md transition hover:shadow-lg disabled:shadow-none sm:w-auto"
          >
            {saving ? (
              <>
                <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                {t("admin.settings_page.saving")}
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                {t("admin.settings_page.save")}
              </>
            )}
          </Button>
        </div>
      </div>

      {/* ── Success Banner ── */}
      {success && (
        <div className="flex items-center justify-between rounded-2xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-700 font-semibold">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            {success}
          </span>
          <button
            onClick={() => setSuccess(null)}
            className="hover:opacity-70 transition-opacity ms-4"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center justify-between rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive font-medium">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            {error}
          </span>
          <button
            onClick={() => setError(null)}
            className="hover:opacity-70 transition-opacity ms-4"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Two-column: General + Access ── */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* General */}
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="pb-4">
            <SectionHeader
              icon={<Globe className="w-4 h-4" />}
              title={t("admin.settings_page.section_general")}
            />
          </CardHeader>
          <CardContent className="space-y-4">
            <Field
              label={t("admin.settings_page.site_name")}
              htmlFor="admin-settings-site-name"
              hint={t("admin.settings_page.fixed_site_name_hint")}
            >
              <input
                id="admin-settings-site-name"
                name="siteName"
                type="text"
                autoComplete="off"
                value={settings.siteName}
                disabled={!settings.siteNameEditable}
                readOnly={!settings.siteNameEditable}
                onChange={(e) => update("siteName", e.target.value)}
                className={inputClass}
                placeholder={t("app.name")}
              />
            </Field>
            <Field
              label={t("admin.settings_page.default_language")}
              htmlFor="admin-settings-default-language-trigger"
            >
              <Select
                value={settings.defaultLanguage}
                onValueChange={(v) =>
                  update(
                    "defaultLanguage",
                    v as SettingsModel["defaultLanguage"],
                  )
                }
              >
                <SelectTrigger
                  id="admin-settings-default-language-trigger"
                  aria-label={t("admin.settings_page.default_language")}
                  className="w-full rounded-xl border-border/50 focus:ring-primary/30"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="en">
                    <span className="flex items-center gap-2">
                      {t("admin.settings_page.language_en")}
                    </span>
                  </SelectItem>
                  <SelectItem value="ar">
                    <span className="flex items-center gap-2">
                      {t("admin.settings_page.language_ar")}
                    </span>
                  </SelectItem>
                  <SelectItem value="nl">
                    <span className="flex items-center gap-2">
                      {t("admin.settings_page.language_nl")}
                    </span>
                  </SelectItem>
                  <SelectItem value="fr">
                    <span className="flex items-center gap-2">
                      {t("admin.settings_page.language_fr")}
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </CardContent>
        </Card>

        {/* Access Control */}
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="pb-4">
            <SectionHeader
              icon={<Lock className="w-4 h-4" />}
              title={t("admin.settings_page.section_access")}
              color="bg-amber-500/10 text-amber-600"
            />
          </CardHeader>
          <CardContent className="space-y-3">
            <Toggle
              label={t("admin.settings_page.allow_registrations")}
              description={t("admin.settings_page.allow_registrations_desc")}
              value={settings.allowRegistrations}
              onChange={(v) => update("allowRegistrations", v)}
            />
            <Toggle
              label={t("admin.settings_page.maintenance_mode")}
              description={t("admin.settings_page.maintenance_mode_desc")}
              value={settings.maintenanceMode}
              onChange={(v) => update("maintenanceMode", v)}
              danger={settings.maintenanceMode}
            />
          </CardContent>
        </Card>
      </div>

      {/* ── Exam Configuration — full width ── */}
      <Card className="border-border/50 shadow-sm">
        <CardHeader className="pb-4">
          <SectionHeader
            icon={<ClipboardList className="w-4 h-4" />}
            title={t("admin.settings_page.section_exam")}
            color="bg-primary/10 text-primary"
          />
        </CardHeader>
        <CardContent className="space-y-5">
          {!settings.examSettingsEditable ? (
            <div className="flex items-start gap-2 rounded-xl border border-brand-navy/20 bg-brand-navy/5 px-3 py-2 text-sm text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-navy dark:text-foreground" />
              <span>{t("admin.settings_page.fixed_exam_note")}</span>
            </div>
          ) : null}
          <div className="grid gap-5 sm:grid-cols-3">
            <Field
              htmlFor="admin-settings-exam-questions"
              label={t("admin.settings_page.exam_questions")}
              hint={t("admin.settings_page.exam_questions_hint")}
            >
              <div className="relative">
                <HelpCircle className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  id="admin-settings-exam-questions"
                  name="examQuestions"
                  type="number"
                  autoComplete="off"
                  min={10}
                  max={100}
                  value={settings.examQuestions}
                  disabled={!settings.examSettingsEditable}
                  onChange={(e) =>
                    update("examQuestions", Number(e.target.value))
                  }
                  className={cn(inputClass, "ps-9")}
                />
              </div>
            </Field>
            <Field
              htmlFor="admin-settings-exam-duration"
              label={t("admin.settings_page.exam_duration")}
              hint={t("admin.settings_page.exam_duration_hint")}
            >
              <div className="relative">
                <Timer className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  id="admin-settings-exam-duration"
                  name="examDurationMinutes"
                  type="number"
                  autoComplete="off"
                  min={1}
                  max={120}
                  step={0.25}
                  value={settings.examDurationMinutes}
                  disabled={!settings.examSettingsEditable}
                  onChange={(e) =>
                    update("examDurationMinutes", Number(e.target.value))
                  }
                  className={cn(inputClass, "ps-9")}
                />
              </div>
            </Field>
            <Field
              htmlFor="admin-settings-passing-score"
              label={t("admin.settings_page.passing_score")}
              hint={t("admin.settings_page.passing_score_hint")}
            >
              <div className="flex items-center gap-3">
                <input
                  id="admin-settings-passing-score"
                  name="passingScorePercent"
                  type="range"
                  min={50}
                  max={100}
                  value={settings.passingScorePercent}
                  disabled={!settings.examSettingsEditable}
                  onChange={(e) =>
                    update("passingScorePercent", Number(e.target.value))
                  }
                  className="h-6 flex-1 accent-primary"
                />
                <div
                  className={cn(
                    "w-14 h-9 rounded-xl flex items-center justify-center text-sm font-semibold border flex-shrink-0",
                    scoreColor,
                  )}
                >
                  {settings.passingScorePercent}%
                </div>
              </div>
            </Field>
          </div>

          {/* Preview chips */}
          <div className="flex flex-wrap gap-3 rounded-2xl border border-border/40 bg-muted/30 p-4">
            <p className="w-full text-xs font-semibold text-muted-foreground  mb-1">
              {t("admin.settings_page.current_exam_config")}
            </p>
            <div className="flex items-center gap-2 rounded-xl bg-background border border-border/50 px-3 py-2">
              <HelpCircle className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold">
                {settings.examQuestions}
              </span>
              <span className="text-xs text-muted-foreground">
                {t("admin.settings_page.summary_questions").toLowerCase()}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-background border border-border/50 px-3 py-2">
              <Timer className="w-4 h-4 text-primary" />
              <span className="text-sm font-bold">
                {settings.examDurationMinutes}
              </span>
              <span className="text-xs text-muted-foreground">
                {t("admin.settings_page.minutes_label")}
              </span>
            </div>
            <div
              className={cn(
                "flex items-center gap-2 rounded-xl border px-3 py-2",
                scoreColor,
              )}
            >
              <Percent className="w-4 h-4" />
              <span className="text-sm font-bold">
                {settings.passingScorePercent}%
              </span>
              <span className="text-xs">
                {t("admin.settings_page.to_pass_label")}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Info Note */}
      <div className="flex items-start gap-3 rounded-2xl border border-brand-navy/20 bg-brand-navy/5 px-4 py-3">
        <Info className="w-4 h-4 text-brand-navy dark:text-foreground flex-shrink-0 mt-0.5" />
        <p className="text-xs text-muted-foreground leading-relaxed">
          {t("admin.settings_page.database_note")}
        </p>
      </div>
    </div>
  );
}
