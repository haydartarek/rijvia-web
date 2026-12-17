import type { ReactNode } from "react";
import {
  LEARNING_PAGE_BACKGROUND_CLASS,
  LEARNING_PAGE_CONTAINER_CLASS,
  LEARNING_SECTION_CLASS,
  PageHeroDescription,
  PageHeroTitle,
  PageSectionSurface,
} from "@/components/ui/page-surface";

export interface ExamEntryStat {
  label: string;
  value: ReactNode;
}

export interface ExamEntryRuleItem {
  icon: ReactNode;
  text: string;
}

/**
 * The start screen of an exam: title, the three facts of the mode, one primary
 * action, then the rules.
 */
export function ExamEntry({ dir, title, subtitle, stats, notice, actions, rulesTitle, rules, rulesFooter }: {
  dir: "ltr" | "rtl";
  title: string;
  subtitle: string;
  stats: ExamEntryStat[];
  notice?: ReactNode;
  actions: ReactNode;
  rulesTitle: string;
  rules: ExamEntryRuleItem[];
  rulesFooter?: ReactNode;
}) {
  return (
    <div className={LEARNING_PAGE_BACKGROUND_CLASS} dir={dir}>
      <div className={LEARNING_PAGE_CONTAINER_CLASS}>
        <div className="mx-auto max-w-3xl space-y-8">
          <section data-testid="exam-intro-surface">
            <div className="space-y-4 sm:space-y-6">
              <div className="space-y-3 text-center">
                <PageHeroTitle className="text-balance">{title}</PageHeroTitle>
                <PageHeroDescription className="mx-auto max-w-3xl text-pretty text-center">
                  {subtitle}
                </PageHeroDescription>
              </div>

              <dl
                data-testid="exam-summary-grid"
                className="grid grid-cols-3 divide-x divide-border/70 rounded-2xl border border-border/60 bg-card py-4 text-center shadow-sm sm:py-5"
              >
                {stats.map((stat) => (
                  <div
                    key={stat.label}
                    data-testid="exam-summary-item"
                    className="flex min-w-0 flex-col-reverse justify-end gap-2 px-2"
                  >
                    <dt className="break-words text-xs font-semibold leading-5 text-muted-foreground sm:text-sm">
                      {stat.label}
                    </dt>
                    <dd className="text-3xl font-semibold leading-none tabular-nums text-secondary dark:text-foreground sm:text-4xl">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>

              {notice}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">{actions}</div>
            </div>
          </section>

          <PageSectionSurface className={`${LEARNING_SECTION_CLASS} shadow-sm`} title={rulesTitle}>
            <aside>
              <div className="divide-y divide-border/60">
                {rules.map((rule) => (
                  <div key={rule.text} className="flex min-w-0 items-center gap-3 py-3">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15"
                      aria-hidden
                    >
                      {rule.icon}
                    </div>
                    <p className="min-w-0 flex-1 break-words text-sm font-medium leading-6 text-secondary dark:text-foreground">
                      {rule.text}
                    </p>
                  </div>
                ))}
              </div>
              {rulesFooter}
            </aside>
          </PageSectionSurface>
        </div>
      </div>
    </div>
  );
}

/** The primary action of an entry screen, identical in every mode. */
export const EXAM_ENTRY_PRIMARY_ACTION_CLASS =
  "h-11 min-h-11 w-full min-w-0 flex-1 gap-2 rounded-md bg-primary px-8 font-bold text-primary-foreground shadow-sm transition hover:bg-primary/90 hover:shadow-md";
