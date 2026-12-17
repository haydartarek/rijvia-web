import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

export type ExamTimerTone = "normal" | "warning" | "urgent";

const TONE_CLASSES: Record<ExamTimerTone, string> = {
  normal: "text-green-700 dark:text-green-300",
  warning: "text-orange-600 dark:text-orange-300",
  urgent: "text-red-600 animate-pulse dark:text-red-300",
};

/** One timer for every timed mode. Each mode keeps its own thresholds and passes the tone. */
export function ExamTimer({ seconds, tone }: { seconds: number; tone: ExamTimerTone }) {
  return (
    <span
      data-timer-tone={tone}
      className={cn(
        "inline-flex items-center gap-1.5 text-[13px] font-semibold tabular-nums sm:text-sm",
        TONE_CLASSES[tone],
      )}
    >
      <Clock className="h-4 w-4" aria-hidden="true" />
      {seconds}s
    </span>
  );
}
