import LessonDetailClient from "@/app/lessons/[lessonId]/lesson-detail-client";
import { notFound } from "next/navigation";
import {
  getPublicLesson,
  getPublicLessons,
  getPublicTrafficSignCatalog,
} from "@/lib/server/public-catalog";
import LessonStructuredData from "@/app/lessons/[lessonId]/lesson-structured-data";
import LessonKeywordSupport from "@/components/lessons/lesson-keyword-support";
import { getRequestLocale } from "@/lib/server/request-locale";

type LessonDetailPageProps = Readonly<{
  params: Promise<{ lessonId: string }>;
}>;

export default async function LessonDetailPage({
  params,
}: LessonDetailPageProps) {
  const { lessonId } = await params;
  const locale = await getRequestLocale();

  const [lesson, lessons, publicSigns] = await Promise.all([
    getPublicLesson(lessonId),
    getPublicLessons(),
    getPublicTrafficSignCatalog(),
  ]);

  // Only declare a missing lesson when the active catalog loaded successfully.
  // Keep the client retry path for temporary failures loading lesson details.
  if (
    !lesson &&
    lessons.length > 0 &&
    !lessons.some(
      (item) => item.lessonCode === lessonId || String(item.id) === lessonId,
    )
  ) {
    return <MissingLesson />;
  }

  return (
    <>
      {lesson && <LessonStructuredData lesson={lesson} />}
      <LessonDetailClient
        initialLesson={lesson}
        initialLessons={lessons}
        availableSignCodes={publicSigns.map((sign) => sign.routeCode)}
      />
      {lesson && (
        <LessonKeywordSupport lessonCode={lesson.lessonCode} locale={locale} />
      )}

    </>
  );
}

// Resolve asynchronous catalog reads before throwing the HTTP fallback.
// This keeps React's development timing instrumentation out of the rejected
// async page while retaining Next's not-found handling in every environment.
function MissingLesson(): null {
  notFound();
  return null;
}
