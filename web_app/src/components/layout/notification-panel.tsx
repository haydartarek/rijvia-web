"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "@/components/localized-link";
import {
  Bell,
  X,
  CheckCheck,
  Loader2,
  Trophy,
  BookX,
  AlertTriangle,
  Flame,
  Star,
  Info,
  UserPlus,
  BarChart2,
  Megaphone,
  BookOpen,
  ArrowRight,
  RotateCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/language-context";
import { useNotifications } from "@/contexts/notification-context";
import {
  getNotifications,
  markNotificationAsRead,
  type AppNotification,
} from "@/services/userService";

// ─── Types & constants ────────────────────────────────────

type NotifType = AppNotification["type"];

interface TypeConfig {
  icon: React.ElementType;
  iconClass: string;
  dotClass: string;
}

const TYPE_CONFIG: Record<string, TypeConfig> = {
  EXAM_PASSED: {
    icon: Trophy,
    iconClass: "text-green-700 dark:text-green-400",
    dotClass: "bg-green-500",
  },
  EXAM_FAILED: {
    icon: BookX,
    iconClass: "text-red-600 dark:text-red-400",
    dotClass: "bg-red-500",
  },
  EXAM_RESULT: {
    icon: Trophy,
    iconClass: "text-blue-700 dark:text-blue-400",
    dotClass: "bg-blue-500",
  },
  WEAK_AREA: {
    icon: AlertTriangle,
    iconClass: "text-amber-700 dark:text-amber-400",
    dotClass: "bg-amber-400",
  },
  STREAK_ACHIEVED: {
    icon: Flame,
    iconClass: "text-orange-700 dark:text-orange-400",
    dotClass: "bg-orange-400",
  },
  ACHIEVEMENT: {
    icon: Star,
    iconClass: "text-yellow-700 dark:text-yellow-400",
    dotClass: "bg-yellow-400",
  },
  STUDY_REMINDER: {
    icon: Bell,
    iconClass: "text-blue-700 dark:text-blue-400",
    dotClass: "bg-blue-400",
  },
  SYSTEM: { icon: Info, iconClass: "text-slate-600 dark:text-slate-400", dotClass: "bg-slate-400" },
  ADMIN_NEW_USER: {
    icon: UserPlus,
    iconClass: "text-emerald-700 dark:text-emerald-400",
    dotClass: "bg-emerald-500",
  },
  ADMIN_EXAM_STATS: {
    icon: BarChart2,
    iconClass: "text-violet-700 dark:text-violet-400",
    dotClass: "bg-violet-500",
  },
  ADMIN_PLATFORM_ALERT: {
    icon: Megaphone,
    iconClass: "text-rose-700 dark:text-rose-400",
    dotClass: "bg-rose-500",
  },
  LESSON_PROGRESS: {
    icon: BookOpen,
    iconClass: "text-teal-700 dark:text-teal-400",
    dotClass: "bg-teal-500",
  },
  NEXT_STEP: {
    icon: ArrowRight,
    iconClass: "text-cyan-700 dark:text-cyan-400",
    dotClass: "bg-cyan-500",
  },
};

const DEFAULT_CFG: TypeConfig = {
  icon: Info,
  iconClass: "text-slate-600 dark:text-slate-400",
  dotClass: "bg-slate-400",
};

const PREVIEW_NOTIFICATION_COUNT = 5;
const MAX_VISIBLE_NOTIFICATIONS = 15;

function mergeUniqueNotifications(
  primary: AppNotification[],
  fallback: AppNotification[] = [],
): AppNotification[] {
  const seen = new Set<number>();
  return [...primary, ...fallback].filter((notification) => {
    if (seen.has(notification.id)) return false;
    seen.add(notification.id);
    return true;
  });
}

function getTypeCfg(type: NotifType): TypeConfig {
  return TYPE_CONFIG[type] ?? DEFAULT_CFG;
}

/** Maps backend notification type → i18n key for translated title */
const TYPE_I18N: Record<string, string> = {
  EXAM_PASSED: "notif.type.exam_passed",
  EXAM_FAILED: "notif.type.exam_failed",
  EXAM_RESULT: "notif.type.exam_result",
  WEAK_AREA: "notif.type.weak_area",
  STREAK_ACHIEVED: "notif.type.streak",
  ACHIEVEMENT: "notif.type.achievement",
  STUDY_REMINDER: "notif.type.reminder",
  SYSTEM: "notif.type.system",
  ADMIN_NEW_USER: "notif.type.admin_new_user",
  ADMIN_EXAM_STATS: "notif.type.admin_exam_stats",
  ADMIN_PLATFORM_ALERT: "notif.type.admin_alert",
  LESSON_PROGRESS: "notif.type.lesson_progress",
  NEXT_STEP: "notif.type.next_step",
};

// ─── Component ────────────────────────────────────────────

export function NotificationPanel() {
  const { t, language } = useLanguage();
  const { unreadCount, markAllRead, revision } = useNotifications();

  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasRequestError, setHasRequestError] = useState(false);
  const [visibleCount, setVisibleCount] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const syncedRevisionRef = useRef(revision);

  // ── Helpers ──────────────────────────────────────────────

  /** Translate relative time using i18n keys */
  const timeAgo = useCallback(
    (iso: string): string => {
      const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
      if (diff < 60) return t("notif.time_just_now");
      if (diff < 3600)
        return t("notif.time_minutes", { n: Math.floor(diff / 60) });
      if (diff < 86400)
        return t("notif.time_hours", { n: Math.floor(diff / 3600) });
      return t("notif.time_days", { n: Math.floor(diff / 86400) });
    },
    [t],
  );

  // ── Sync badge with parent ─────────────────────────────
  // (removed — unreadCount now comes directly from context)

  // ── Click-outside to close ────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (!panelRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [isOpen]);

  // ── Escape closes the panel ───────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [isOpen]);

  // ── Load + auto-mark-all-read when panel opens ────────
  const openPanel = useCallback(async () => {
    syncedRevisionRef.current = revision;
    setIsOpen(true);
    setIsLoading(true);
    setHasRequestError(false);
    try {
      const notifs = mergeUniqueNotifications(await getNotifications());
      setItems(notifs);
      setVisibleCount(
        notifs.length >= MAX_VISIBLE_NOTIFICATIONS
          ? PREVIEW_NOTIFICATION_COUNT
          : Math.min(notifs.length, MAX_VISIBLE_NOTIFICATIONS),
      );
      if (unreadCount > 0) {
        await markAllRead();
      }
    } catch {
      setHasRequestError(true);
    } finally {
      setIsLoading(false);
    }
  }, [unreadCount, markAllRead, revision]);

  useEffect(() => {
    if (!isOpen || revision <= syncedRevisionRef.current) return;

    let cancelled = false;
    const syncOpenPanel = async () => {
      try {
        const latest = await getNotifications();
        if (cancelled) return;
        setItems((current) => mergeUniqueNotifications(latest, current));
        if (latest.length < MAX_VISIBLE_NOTIFICATIONS) {
          setVisibleCount((current) => Math.max(current, latest.length));
        }
        await markAllRead();
        syncedRevisionRef.current = revision;
        setHasRequestError(false);
      } catch {
        setHasRequestError(true);
      }
    };
    void syncOpenPanel();
    return () => {
      cancelled = true;
    };
  }, [isOpen, revision, markAllRead]);

  const showLatestNotifications = useCallback(async () => {
    setIsLoadingMore(true);
    try {
      const latest = await getNotifications();
      setItems((current) => mergeUniqueNotifications(latest, current));
      setVisibleCount(MAX_VISIBLE_NOTIFICATIONS);
      setHasRequestError(false);
    } catch {
      setHasRequestError(true);
    } finally {
      setIsLoadingMore(false);
    }
  }, []);

  // ── Mark one as read locally + on server ─────────────
  const handleItemClick = useCallback(
    async (notif: AppNotification, closePanel = false) => {
      if (closePanel) {
        setIsOpen(false);
      }

      if (!notif.isRead) {
        try {
          await markNotificationAsRead(notif.id);
          setItems((prev) =>
            prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)),
          );
        } catch {
          setHasRequestError(true);
        }
      }
    },
    [],
  );

  const badgeCount = unreadCount > 99 ? "99+" : unreadCount;
  const visibleItems = items.slice(
    0,
    Math.min(visibleCount, MAX_VISIBLE_NOTIFICATIONS),
  );
  const canShowLatest =
    items.length >= MAX_VISIBLE_NOTIFICATIONS &&
    visibleCount < MAX_VISIBLE_NOTIFICATIONS;

  return (
    <div ref={panelRef} className="relative">
      {/* ── Bell trigger ── */}
      <Button
        variant="ghost"
        size="sm"
        className={cn(
          "relative h-11 w-11 rounded-full border border-border/70 bg-card p-0 shadow-sm transition duration-200",
          isOpen
            ? "border-primary/20 bg-primary/10 text-primary"
            : "text-muted-foreground hover:border-primary/20 hover:bg-muted/50 hover:text-primary",
        )}
        aria-label={
          unreadCount > 0
            ? `${t("notif.title")} (${unreadCount} ${t("notif.unread_label")})`
            : t("notif.title")
        }
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onClick={isOpen ? () => setIsOpen(false) : openPanel}
      >
        <Bell
          className={cn(
            "h-[18px] w-[18px] transition duration-200",
            isOpen ? "text-primary" : "text-muted-foreground",
            unreadCount > 0 && !isOpen && "motion-safe:animate-[wiggle_1s_ease-in-out]",
          )}
        />
        {unreadCount > 0 && (
          <>
            {/* Badge */}
            <span
              className={cn(
                "absolute -end-1 -top-1 flex min-w-[18px] h-[18px] items-center justify-center",
                "rounded-full bg-red-600",
                "px-1 text-[10px] font-semibold leading-none text-white",
                "shadow-md ring-[1.5px] ring-background",
              )}
            >
              {badgeCount}
            </span>
          </>
        )}
      </Button>

      {/* ── Panel ── */}
      {isOpen && (
        <div
          data-testid="notification-popover" dir={language === "ar" ? "rtl" : "ltr"}
          role="dialog"
          aria-label={t("notif.title")}
          className={cn(
            "fixed inset-x-2 top-[70px] z-50 w-auto max-w-none sm:absolute sm:inset-x-auto sm:end-0 sm:top-[calc(100%+10px)] sm:w-[28rem] sm:max-w-[calc(100vw-1rem)]",
            "rounded-2xl border border-border/70 bg-card",
            "p-3 shadow-md",
            "animate-in fade-in-0 zoom-in-95 duration-150",
          )}
        >
          {/* Header */}
          <div className="mb-2 flex items-center justify-between rounded-2xl border border-border/60 bg-muted/35 px-3.5 py-3">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">
                {t("notif.title")}
              </span>
              {unreadCount > 0 && (
                <span className="rounded-full border border-red-200/70 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300">
                  {badgeCount} {t("notif.badge_new")}
                </span>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 rounded-full border border-border/60 bg-background/80 p-0 text-muted-foreground shadow-sm transition-colors hover:border-primary/20 hover:bg-background hover:text-primary"
              onClick={() => setIsOpen(false)}
              aria-label={t("notif.close")}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Body */}
          {hasRequestError && (
            <div role="alert" className="mb-2 flex items-center gap-2 px-3 py-2 text-sm text-destructive">
              <span className="min-w-0 flex-1">{t("notif.request_failed")}</span>
              <Button type="button" variant="ghost" size="icon" onClick={() => void openPanel()}
                aria-label={t("notif.retry")} title={t("notif.retry")}>
                <RotateCw className="h-4 w-4" />
              </Button>
            </div>
          )}
          <div className="max-h-[420px] overflow-y-auto px-0.5">
            {isLoading ? (
              // Loading state
              <div className="flex items-center justify-center rounded-2xl border border-border/50 bg-background/70 py-10">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              </div>
            ) : items.length === 0 && !hasRequestError ? (
              // Empty state
              <div className="flex flex-col items-center gap-2 rounded-2xl border border-border/50 bg-background/70 py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border/60 bg-muted/60 shadow-sm">
                  <CheckCheck className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-semibold text-foreground">
                  {t("notif.empty_title")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("notif.empty_subtitle")}
                </p>
              </div>
            ) : (
              // Notification list
              <ul className="space-y-1.5" role="list">
                {visibleItems.map((notif) => {
                  const cfg = getTypeCfg(notif.type);
                  const Icon = cfg.icon;
                  const typeKey = TYPE_I18N[notif.type];
                  const displayTitle = typeKey ? t(typeKey) : notif.title;
                  const displayMessage = (() => {
                    if (!notif.messageKey) return notif.message;
                    try {
                      const params = notif.messageParams
                        ? (JSON.parse(notif.messageParams) as Record<
                            string,
                            string | number
                          >)
                        : undefined;
                      if (params) {
                        const suffix =
                          language === "ar"
                            ? "Ar"
                            : language === "nl"
                              ? "Nl"
                              : language === "fr"
                                ? "Fr"
                                : "En";
                        if (notif.type === "WEAK_AREA") {
                          const localizedCategory = params[`category${suffix}`];
                          if (localizedCategory) params.category = localizedCategory;
                        }
                        if (
                          notif.type === "LESSON_PROGRESS" ||
                          notif.type === "NEXT_STEP"
                        ) {
                          const localizedLesson = params[`lesson${suffix}`];
                          if (localizedLesson) params.lesson = localizedLesson;
                        }
                      }
                      return t(notif.messageKey, params);
                    } catch {
                      return notif.message;
                    }
                  })();

                  const content = (
                    <div
                      className={cn(
                        "flex min-w-0 items-start gap-3 rounded-xl border border-border/60 bg-background px-3 py-3.5 transition-colors",
                        "cursor-pointer hover:border-primary/10 hover:bg-primary/[0.04]",
                        !notif.isRead &&
                          "border-primary/10 bg-primary/[0.06] shadow-sm",
                      )}
                      onClick={
                        notif.link
                          ? undefined
                          : () => {
                              void handleItemClick(notif);
                            }
                      }
                    >
                      {/* Icon */}
                      <div
                        className={cn(
                          "relative flex h-10 w-10 shrink-0 items-center justify-center",
                          "rounded-2xl border border-border/60 bg-background/90 shadow-sm",
                        )}
                      >
                        <Icon className={cn("h-4 w-4", cfg.iconClass)} />
                        {!notif.isRead && (
                          <span
                            className={cn(
                              "absolute -end-0.5 -top-0.5 h-2.5 w-2.5 rounded-full",
                              cfg.dotClass,
                              "ring-2 ring-background",
                            )}
                          />
                        )}
                      </div>

                      {/* Text */}
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            "break-words text-sm leading-6 [overflow-wrap:anywhere]",
                            notif.isRead
                              ? "font-semibold text-foreground/80"
                              : "font-bold text-foreground",
                          )}
                        >
                          {displayTitle}
                        </p>
                        <p
                          dir="auto"
                          className="mt-1 whitespace-normal break-words text-sm leading-6 text-muted-foreground [overflow-wrap:anywhere]"
                        >
                          {displayMessage}
                        </p>
                        <p className="mt-2 text-xs leading-5 text-muted-foreground">
                          {timeAgo(notif.createdAt)}
                        </p>
                      </div>
                    </div>
                  );

                  return (
                    <li key={notif.id}>
                      {notif.link ? (
                        <Link
                          href={notif.link}
                          className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                          onClick={() => {
                            void handleItemClick(notif, true);
                          }}
                        >
                          {content}
                        </Link>
                      ) : (
                        content
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Footer */}
          {canShowLatest && (
            <div className="mt-2 rounded-2xl border border-border/60 bg-muted/30 px-3 py-2.5">
              <Button
                data-testid="show-latest-notifications"
                type="button"
                variant="ghost"
                size="sm"
                className="h-9 w-full cursor-pointer rounded-xl text-xs font-semibold text-muted-foreground hover:bg-background/80 hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary/20"
                disabled={isLoadingMore}
                aria-label={t("notif.show_latest_15")}
                onClick={() => {
                  void showLatestNotifications();
                }}
              >
                {isLoadingMore ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {t("common.loading")}
                  </>
                ) : (
                  t("notif.show_latest_15")
                )}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
