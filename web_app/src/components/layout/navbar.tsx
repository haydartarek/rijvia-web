"use client";

import { useLocalizedRouter } from "@/hooks/use-localized-router";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import Link from "@/components/localized-link";
import {
  ChevronDown,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  UserPlus,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/auth-context";
import { useLanguage } from "@/contexts/language-context";
import { useCookieConsent } from "@/contexts/cookie-consent-context";
import { useSearch } from "@/hooks/use-search";
import {
  SearchDropdown,
  type SearchResult,
} from "@/components/layout/search-dropdown";
import { NotificationPanel } from "@/components/layout/notification-panel";
import { LANGUAGES, ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useRoutePathname } from "@/hooks/use-route-pathname";

type LangCode = "en" | "ar" | "nl" | "fr";

const NAV_ITEMS = [
  { name: "nav.home", compactName: "nav.compact_home", href: "/" },
  {
    name: "nav.lessons",
    compactName: "nav.compact_lessons",
    href: ROUTES.LESSONS,
  },
  {
    name: "nav.traffic_signs",
    compactName: "nav.compact_traffic_signs",
    href: ROUTES.TRAFFIC_SIGNS,
  },
  {
    name: "nav.practice",
    compactName: "nav.compact_practice",
    href: ROUTES.PRACTICE,
  },
  { name: "nav.exam", compactName: "nav.compact_exam", href: ROUTES.EXAM },
  {
    name: "nav.videos",
    compactName: "nav.compact_videos",
    href: ROUTES.VIDEOS,
  },
  { name: "nav.blog", compactName: "nav.blog", href: "/blog" },
] as const;

const AUTH_PATHS = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
];

const subscribeToHydration = () => () => {};
const getClientHydrationSnapshot = () => true;
const getServerHydrationSnapshot = () => false;

function getRoleLabelKey(role?: string) {
  if (role === "ADMIN") return "nav.role_admin";
  if (role === "MODERATOR") return "nav.role_moderator";
  return "nav.role_member";
}

function NavLink({
  href,
  label,
  compactLabel,
  pathname,
}: {
  href: string;
  label: string;
  compactLabel: string;
  pathname: string;
}) {
  const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <Link
      href={href}
      prefetch={false}
      aria-label={label}
      className={cn(
        "relative shrink-0 whitespace-nowrap rounded-lg px-2.5 py-2.5 text-sm font-semibold transition-colors duration-300 after:pointer-events-none after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:origin-center after:rounded-md after:bg-primary after:content-[''] after:transition-[transform,opacity] after:duration-[320ms] after:ease-in-out motion-reduce:after:transition-none sm:px-3 xl:px-2 xl:text-sm min-[1800px]:px-3",
        isActive
          ? "bg-primary/10 text-foreground after:scale-x-100 after:opacity-100"
          : "text-muted-foreground hover:bg-background/85 hover:text-foreground after:scale-x-0 after:opacity-0",
      )}
    >
      {compactLabel}
    </Link>
  );
}

export function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const { t, language, setLanguage, isRTL } = useLanguage();
  const { resolvedTheme, setTheme } = useTheme();
  const { consent, openSettings } = useCookieConsent();
  const pathname = useRoutePathname();
  const router = useLocalizedRouter();
  const searchContainer = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopSearchOpen, setDesktopSearchOpen] = useState(false);
  const themeMounted = useSyncExternalStore(
    subscribeToHydration,
    getClientHydrationSnapshot,
    getServerHydrationSnapshot,
  );

  const isAuthPage = AUTH_PATHS.some(
    (route) => pathname === route || pathname.startsWith(route + "/"),
  );
  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdminDashboardPage = pathname === "/admin/dashboard";

  const currentLanguage = LANGUAGES.find((item) => item.code === language);
  const isAdmin = user?.role === "ADMIN";
  const isStaff = user?.role === "ADMIN" || user?.role === "MODERATOR";
  const roleLabel = t(getRoleLabelKey(user?.role));
  const primaryNavigationItems = NAV_ITEMS.filter(
    (item) => language === "ar" || item.href !== ROUTES.VIDEOS,
  );
  const displayName = user?.fullName ?? user?.username ?? t("nav.profile");
  const userInitial = displayName.trim().charAt(0).toUpperCase();
  const isDarkTheme = resolvedTheme === "dark";
  const toggleTheme = useCallback(() => {
    if (!consent?.preferences) {
      openSettings();
      return;
    }
    setTheme(isDarkTheme ? "light" : "dark");
  }, [consent?.preferences, isDarkTheme, openSettings, setTheme]);

  const {
    query: searchQuery,
    results: searchResults,
    isLoading: isSearchLoading,
    isOpen: isSearchOpen,
    highlightedIndex,
    handleQueryChange,
    handleClear,
    handleKeyDown,
  } = useSearch(language);

  const handleSelectResult = useCallback(
    (result: SearchResult) => {
      router.push(result.href);
      handleClear();
      setDesktopSearchOpen(false);
      setMobileMenuOpen(false);
    },
    [router, handleClear],
  );

  const handleLogout = useCallback(() => {
    setMobileMenuOpen(false);
    void logout();
  }, [logout]);

  const handleSearchKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setDesktopSearchOpen(false);
        handleClear();
      } else if (
        e.key === "Enter" &&
        searchResults.length > 0 &&
        isSearchOpen
      ) {
        e.preventDefault();
        const hit = searchResults[highlightedIndex];
        if (hit) handleSelectResult(hit);
      } else {
        handleKeyDown(e);
      }
    },
    [
      searchResults,
      isSearchOpen,
      highlightedIndex,
      handleSelectResult,
      handleKeyDown,
      handleClear,
    ],
  );

  useEffect(() => {
    if (!desktopSearchOpen) return;
    searchInput.current?.focus();
  }, [desktopSearchOpen]);

  useEffect(() => {
    if (!desktopSearchOpen) return;
    const handler = (e: MouseEvent) => {
      if (!searchContainer.current?.contains(e.target as Node)) {
        setDesktopSearchOpen(false);
        handleClear();
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [desktopSearchOpen, handleClear]);

  if (isAuthPage || (isAdminPage && !isAdminDashboardPage)) return null;

  return (
    <nav
      data-testid="site-navbar"
      className="sticky top-0 z-50 h-[75px] bg-background px-2 py-2"
    >
      <div className="mx-auto flex h-[58px] w-full max-w-[1560px] items-center justify-between gap-2 rounded-2xl border border-border/60 bg-card/95 px-3 shadow-sm sm:px-4 xl:gap-1 xl:px-2 min-[1536px]:gap-3 min-[1536px]:px-5">
        <Link
          href="/"
          prefetch={false}
          aria-label="RijVia"
          className="flex shrink-0 items-center"
        >
          <span className="relative block h-11 w-[72px] shrink-0 min-[360px]:w-[100px] sm:w-[132px] min-[1536px]:h-12 min-[1536px]:w-[144px]">
            <Image
              src="/images/logo.png"
              alt=""
              aria-hidden="true"
              fill
              sizes="(min-width: 1536px) 144px, 132px"
              className="object-contain dark:hidden"
              priority
            />
            <Image
              src="/images/logo-dark.png"
              alt=""
              aria-hidden="true"
              fill
              sizes="(min-width: 1536px) 144px, 132px"
              className="hidden object-contain dark:block"
              priority
            />
          </span>
        </Link>

        <div
          data-testid="desktop-primary-navigation"
          className="hidden min-w-0 flex-1 items-center justify-center xl:flex"
        >
          <div className="flex min-w-0 items-center gap-1 rounded-xl bg-muted/40 p-1 min-[1800px]:gap-1.5 min-[1800px]:p-1.5">
            {primaryNavigationItems.map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                label={t(item.name)}
                compactLabel={t(item.compactName)}
                pathname={pathname}
              />
            ))}
          </div>
        </div>

        <div
          data-testid="navbar-actions"
          className="flex shrink-0 items-center gap-1"
        >
          <div
            ref={searchContainer}
            className="relative hidden shrink-0 items-center xl:flex"
          >
            <button
              type="button"
              aria-label={t("nav.search")}
              aria-expanded={desktopSearchOpen}
              aria-controls="navbar-search-panel"
              onClick={() => {
                if (desktopSearchOpen) handleClear();
                setDesktopSearchOpen((open) => !open);
              }}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-card text-muted-foreground shadow-sm transition-colors hover:border-primary/20 hover:bg-muted/50 hover:text-primary focus:outline-none focus:ring-4 focus:ring-primary/12"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            {desktopSearchOpen ? (
              <div
                id="navbar-search-panel"
                className={cn(
                  "absolute top-[calc(100%+0.5rem)] z-50 w-80 max-w-[calc(100vw-1rem)]",
                  isRTL ? "left-0" : "right-0",
                )}
              >
                <div className="relative">
                  <Search
                    className={cn(
                      "pointer-events-none absolute top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground",
                      isRTL ? "right-4" : "left-4",
                    )}
                  />
                  <input
                    ref={searchInput}
                    id="navbar-search"
                    name="search"
                    type="text"
                    autoComplete="off"
                    aria-label={t("nav.search")}
                    placeholder={t("nav.search")}
                    value={searchQuery}
                    onChange={(e) => handleQueryChange(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    className={cn(
                      "h-11 w-full rounded-xl border border-border/60 bg-background py-2 text-sm shadow-lg transition duration-200 focus:border-primary/30 focus:outline-none focus:ring-4 focus:ring-primary/12",
                      isRTL ? "pl-11 pr-10" : "pl-10 pr-11",
                    )}
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={handleClear}
                      aria-label={t("nav.clear_search")}
                      className={cn(
                        "absolute top-1/2 z-10 -translate-y-1/2 flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground",
                        isRTL ? "left-2" : "right-2",
                      )}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
                {isSearchOpen ? (
                  <SearchDropdown
                    results={searchResults}
                    isLoading={isSearchLoading}
                    query={searchQuery}
                    highlightedIndex={highlightedIndex}
                    onSelect={handleSelectResult}
                  />
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="hidden lg:block">
            {user ? <NotificationPanel /> : null}
          </div>

          {user ? (
            <div data-testid="mobile-notifications" className="lg:hidden">
              <NotificationPanel />
            </div>
          ) : null}

          {isAuthenticated && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={t("nav.account_menu")}
                  className="relative h-11 w-11 rounded-full border border-border/70 bg-card p-0 shadow-sm transition duration-200 hover:border-primary/20 hover:bg-muted/50 focus:outline-none focus:ring-4 focus:ring-primary/12"
                >
                  <span
                    className={cn(
                      "flex h-full w-full items-center justify-center rounded-full text-[15px] font-semibold uppercase text-primary-foreground shadow-sm ring-1",
                      isStaff
                        ? "bg-primary ring-primary/25"
                        : "bg-secondary ring-secondary/20",
                    )}
                  >
                    {userInitial}
                  </span>
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                data-testid="account-menu-content"
                align="end"
                collisionPadding={8}
                className="w-72 max-w-[calc(100vw-1rem)]"
              >
                <div className="mb-2 rounded-2xl border border-border/60 bg-muted/35 px-3.5 py-3.5">
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold uppercase text-primary-foreground shadow-sm ring-1",
                        isStaff
                          ? "bg-primary ring-primary/25"
                          : "bg-secondary ring-secondary/20",
                      )}
                    >
                      {userInitial}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {displayName}
                      </p>
                      {user.email ? (
                        <p
                          dir="ltr"
                          title={user.email}
                          className="mt-0.5 truncate text-start text-xs text-muted-foreground"
                        >
                          {user.email}
                        </p>
                      ) : null}
                      {isStaff ? (
                        <p className="mt-1 text-[10px] font-semibold text-primary">
                          {roleLabel}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>

                <DropdownMenuItem
                  asChild
                  className="min-h-12 cursor-pointer whitespace-nowrap border-primary/10 bg-primary/[0.06] text-foreground"
                >
                  <Link href={ROUTES.DASHBOARD} prefetch={false}>
                    <LayoutDashboard className="h-4 w-4 text-primary" />
                    <span className="min-w-0 truncate">
                      {t("nav.dashboard")}
                    </span>
                  </Link>
                </DropdownMenuItem>

                {isAdmin ? (
                  <>
                    <DropdownMenuItem
                      asChild
                      className="min-h-12 cursor-pointer whitespace-nowrap"
                    >
                      <Link href="/admin/dashboard" prefetch={false}>
                        <LayoutDashboard className="h-4 w-4 text-primary" />
                        <span className="min-w-0 truncate">
                          {t("nav.admin_panel")}
                        </span>
                      </Link>
                    </DropdownMenuItem>
                  </>
                ) : null}

                <DropdownMenuItem
                  asChild
                  className="min-h-12 cursor-pointer whitespace-nowrap"
                >
                  <Link href={ROUTES.PROFILE} prefetch={false}>
                    <Settings className="h-4 w-4 text-muted-foreground" />
                    <span className="min-w-0 truncate">{t("nav.profile")}</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={logout}
                  className="min-h-12 cursor-pointer whitespace-nowrap text-red-600 focus:text-red-600"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="min-w-0 truncate">{t("auth.logout")}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}

          <button
            type="button"
            aria-label={
              themeMounted
                ? isDarkTheme
                  ? t("nav.theme_light")
                  : t("nav.theme_dark")
                : t("nav.toggle_theme")
            }
            title={
              themeMounted
                ? isDarkTheme
                  ? t("nav.theme_light")
                  : t("nav.theme_dark")
                : t("nav.toggle_theme")
            }
            onClick={toggleTheme}
            className="hidden h-11 w-11 items-center justify-center rounded-xl border border-border/60 bg-card text-muted-foreground shadow-sm transition-colors hover:border-primary/20 hover:bg-muted/50 hover:text-primary min-[1536px]:inline-flex"
          >
            {themeMounted && isDarkTheme ? (
              <Sun className="h-[18px] w-[18px]" />
            ) : (
              <Moon className="h-[18px] w-[18px]" />
            )}
          </button>

          <div data-testid="navbar-language" className="order-1 xl:order-none">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={`${currentLanguage?.flag ?? ""} ${t("nav.language_menu")}`.trim()}
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-border/60 bg-card px-2.5 text-sm font-semibold shadow-sm transition-colors hover:border-primary/20 hover:bg-muted/50 xl:w-11 xl:justify-center xl:px-0 min-[1536px]:w-auto min-[1536px]:gap-2 min-[1536px]:px-3"
                >
                  <span className="text-xs font-bold text-muted-foreground">
                    {currentLanguage?.flag}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground xl:hidden min-[1536px]:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-52"
              >
                {LANGUAGES.map((lang) => (
                  <DropdownMenuItem
                    key={lang.code}
                    onClick={() => setLanguage(lang.code as LangCode)}
                    className={cn(
                      language === lang.code &&
                        "border-primary/12 bg-primary/[0.09] font-bold text-foreground",
                    )}
                  >
                    <span>{lang.flag}</span>
                    <span className="text-sm">{lang.nativeName}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {!isAuthenticated || !user ? (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="h-11 rounded-xl px-2.5 font-semibold xl:w-11 xl:px-0 min-[1536px]:w-auto min-[1536px]:px-4"
              >
                <Link
                  href={ROUTES.LOGIN}
                  prefetch={false}
                  aria-label={t("auth.login")}
                  title={t("auth.login")}
                >
                  <LogIn className="hidden h-4 w-4 xl:block min-[1536px]:hidden" />
                  <span className="xl:hidden min-[1536px]:inline">
                    {t("auth.login")}
                  </span>
                </Link>
              </Button>
              <Button
                size="sm"
                asChild
                className="h-11 rounded-xl px-3 font-semibold shadow-sm xl:w-11 xl:px-0 min-[1536px]:w-auto min-[1536px]:px-5"
              >
                <Link
                  href={ROUTES.REGISTER}
                  prefetch={false}
                  aria-label={t("auth.register")}
                  title={t("auth.register")}
                >
                  <UserPlus className="hidden h-4 w-4 xl:block min-[1536px]:hidden" />
                  <span className="xl:hidden min-[1536px]:inline">
                    {t("auth.register")}
                  </span>
                </Link>
              </Button>
            </div>
          ) : null}

          <div className="order-2 flex items-center xl:order-none xl:hidden">
            <Dialog open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-11 w-11 rounded-xl border-border/60 bg-card p-0 shadow-sm transition duration-200 hover:border-primary/20 hover:bg-muted/50"
                >
                  <span className="sr-only">{t("nav.open_menu")}</span>
                  <Menu className="h-5 w-5" />
                </Button>
              </DialogTrigger>

              <DialogContent
                data-testid="mobile-navigation-dialog"
                showCloseButton={false}
                overlayClassName="bg-secondary/35"
                className="left-0 top-[75px] h-[calc(100dvh-75px)] max-h-[calc(100dvh-75px)] w-screen max-w-none translate-x-0 translate-y-0 rounded-none border-x-0 border-b border-border/60 bg-background/90 p-0 shadow-lg backdrop-blur-2xl supports-[backdrop-filter]:bg-background/78"
              >
                <DialogTitle className="sr-only">
                  {t("nav.open_menu")}
                </DialogTitle>
                <DialogDescription className="sr-only">
                  {t("nav.mobile_menu_description")}
                </DialogDescription>

                <div className="flex h-full flex-col overflow-hidden">
                  <div className="border-b border-border/60 bg-background px-4 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
                          <Menu className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {t("nav.open_menu")}
                          </p>
                          <p className="truncate text-xs font-medium text-muted-foreground">
                            {isAuthenticated ? displayName : t("app.name")}
                          </p>
                        </div>
                      </div>

                      <DialogClose asChild>
                        <button
                          type="button"
                          aria-label={t("common.close")}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border/70 bg-card text-muted-foreground shadow-sm transition-colors hover:border-primary/20 hover:bg-muted/50 hover:text-primary"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </DialogClose>
                    </div>

                    <div className="mt-4 flex items-center gap-2 rounded-3xl border border-border/60 bg-muted/35 p-2">
                      <button
                        type="button"
                        aria-label={
                          themeMounted
                            ? isDarkTheme
                              ? t("nav.theme_light")
                              : t("nav.theme_dark")
                            : t("nav.toggle_theme")
                        }
                        title={
                          themeMounted
                            ? isDarkTheme
                              ? t("nav.theme_light")
                              : t("nav.theme_dark")
                            : t("nav.toggle_theme")
                        }
                        onClick={toggleTheme}
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border/70 bg-card text-muted-foreground shadow-sm transition-colors hover:border-primary/20 hover:bg-muted/50 hover:text-primary"
                      >
                        {themeMounted && isDarkTheme ? (
                          <Sun className="h-[18px] w-[18px]" />
                        ) : (
                          <Moon className="h-[18px] w-[18px]" />
                        )}
                      </button>

                    </div>

                    {isAuthenticated && user ? (
                      <div className="mt-4 flex items-center gap-3 rounded-3xl border border-border/60 bg-card/85 px-3.5 py-3.5 shadow-sm">
                        <span
                          className={cn(
                            "flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-base font-semibold uppercase text-primary-foreground shadow-sm ring-1",
                            isStaff
                              ? "bg-primary ring-primary/25"
                              : "bg-secondary ring-secondary/20",
                          )}
                        >
                          {userInitial}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-foreground">
                            {displayName}
                          </p>
                          <p
                            dir={isStaff ? undefined : "ltr"}
                            title={isStaff ? roleLabel : user.email}
                            className="truncate text-start text-xs text-muted-foreground"
                          >
                            {isStaff
                              ? roleLabel
                              : (user.email ?? t("nav.profile"))}
                          </p>
                        </div>
                      </div>
                    ) : null}
                  </div>

                  <div className="flex-1 overflow-y-auto px-4 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                    <div className="grid gap-2.5">
                      {primaryNavigationItems.map((item) => {
                        const isActive =
                          item.href === "/"
                            ? pathname === "/"
                            : pathname.startsWith(item.href);

                        return (
                          <DialogClose asChild key={item.href}>
                            <Link
                              href={item.href}
                              prefetch={false}
                              className={cn(
                                "flex min-h-12 items-center justify-between whitespace-nowrap rounded-3xl border px-4 py-4 text-sm font-semibold transition duration-200",
                                isActive
                                  ? "border-primary/20 bg-primary/[0.07] text-foreground shadow-sm"
                                  : "border-border/60 bg-card/80 text-foreground hover:border-primary/20 hover:bg-muted/40",
                              )}
                            >
                              <span className="min-w-0 truncate">
                                {t(item.name)}
                              </span>
                              <span
                                className={cn(
                                  "h-2.5 w-2.5 shrink-0 rounded-full",
                                  isActive ? "bg-primary" : "bg-border",
                                )}
                              />
                            </Link>
                          </DialogClose>
                        );
                      })}
                    </div>

                    <div className="mt-4 rounded-3xl border border-border/60 bg-card/70 p-3 shadow-sm">
                      <div className="grid gap-2">
                        {!isAuthenticated ? (
                          <>
                            <DialogClose asChild>
                              <Link
                                href={ROUTES.LOGIN}
                                prefetch={false}
                                className="flex items-center justify-between rounded-2xl border border-border/60 bg-background/80 px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:border-primary/20 hover:bg-muted/40"
                              >
                                <span>{t("auth.login")}</span>
                                <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                              </Link>
                            </DialogClose>
                            <DialogClose asChild>
                              <Link
                                href={ROUTES.REGISTER}
                                prefetch={false}
                                className="flex items-center justify-between rounded-2xl border border-primary/15 bg-primary/[0.07] px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:border-primary/25 hover:bg-primary/[0.11]"
                              >
                                <span>{t("auth.register")}</span>
                                <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                              </Link>
                            </DialogClose>
                          </>
                        ) : (
                          <>
                            {isAdmin ? (
                              <DialogClose asChild>
                                <Link
                                  href="/admin/dashboard"
                                  prefetch={false}
                                  className="flex min-h-12 items-center gap-3 whitespace-nowrap rounded-2xl border border-border/60 bg-background/80 px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:border-primary/20 hover:bg-muted/40"
                                >
                                  <LayoutDashboard className="h-4 w-4 shrink-0 text-primary" />
                                  <span className="min-w-0 truncate">
                                    {t("nav.admin_panel")}
                                  </span>
                                </Link>
                              </DialogClose>
                            ) : null}
                            <DialogClose asChild>
                              <Link
                                href={ROUTES.PROFILE}
                                prefetch={false}
                                className="flex min-h-12 items-center gap-3 whitespace-nowrap rounded-2xl border border-border/60 bg-background/80 px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:border-primary/20 hover:bg-muted/40"
                              >
                                <Settings className="h-4 w-4 shrink-0 text-muted-foreground" />
                                <span className="min-w-0 truncate">
                                  {t("nav.profile")}
                                </span>
                              </Link>
                            </DialogClose>
                            <button
                              type="button"
                              onClick={handleLogout}
                              className="flex min-h-12 items-center gap-3 whitespace-nowrap rounded-2xl border border-destructive/15 bg-destructive/[0.05] px-4 py-3 text-sm font-semibold text-destructive transition-colors hover:border-destructive/25 hover:bg-destructive/[0.08]"
                            >
                              <LogOut className="h-4 w-4 shrink-0" />
                              <span className="min-w-0 truncate">
                                {t("auth.logout")}
                              </span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>
    </nav>
  );
}
