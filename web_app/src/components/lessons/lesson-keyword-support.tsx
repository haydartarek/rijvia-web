import { getLessonSearchCopy } from "@/lib/learning-seo-copy";

type LessonKeywordSupportProps = Readonly<{
  lessonCode: string;
  locale: string;
}>;

export default function LessonKeywordSupport({
  lessonCode,
  locale,
}: LessonKeywordSupportProps) {
  const searchCopy = getLessonSearchCopy(lessonCode, locale);
  if (!searchCopy) {
    return null;
  }

  const headingId = `lesson-keyword-support-${lessonCode}`;

  return (
    <section
      dir={locale === "ar" ? "rtl" : "ltr"}
      aria-labelledby={headingId}
      className="container mx-auto px-4 pb-8"
    >
      <div className="mx-auto max-w-5xl rounded-2xl border border-border/50 bg-card/80 p-5 shadow-sm sm:p-6">
        <h2
          id={headingId}
          className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
        >
          {searchCopy.heading}
        </h2>
        <div className="mt-3 space-y-3 text-sm leading-7 text-muted-foreground sm:text-base">
          {searchCopy.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </div>
    </section>
  );
}
