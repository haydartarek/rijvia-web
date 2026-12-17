import {
  render,
  screen,
  within,
} from "@testing-library/react";
import LessonDetailClient from "./lesson-detail-client";
import type {
  LessonDetail,
} from "@/lib/types";

let mockLessonId = "TH01";
let mockLanguage = "en";

jest.mock(
  "next/navigation",
  () => ({
    useParams: () => ({
      lessonId: mockLessonId,
    }),
    usePathname: () =>
      "/lessons/TH01",
  }),
);

jest.mock(
  "@/contexts/language-context",
  () => ({
    useLanguage: () => ({
      t: (key: string) => key,
      language: mockLanguage,
    }),
  }),
);

jest.mock(
  "@/contexts/auth-context",
  () => ({
    useAuth: () => ({
      user: null,
    }),
  }),
);

jest.mock(
  "@/services/lessonService",
  () => ({
    getLessonByCode: jest.fn(),
    getAllLessons: jest.fn(),
    getLessonProgress: jest.fn(),
    markLessonPageRead: jest.fn(),
  }),
);

jest.mock(
  "@/lib/api",
  () => ({
    isServiceUnavailable: jest.fn(
      () => false,
    ),
    logApiError: jest.fn(),
  }),
);

jest.mock(
  "@/components/localized-link",
  () => ({
    __esModule: true,
    default: ({
      href,
      children,
      ...props
    }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
      <a
        href={String(href)}
        {...props}
      >
        {children}
      </a>
    ),
  }),
);

const lesson: LessonDetail = {
  id: 1,
  lessonCode: "TH01",
  icon: "",
  titleEn:
    "Priority and intersections",
  titleAr:
    "الأولوية والتقاطعات",
  titleNl:
    "Voorrang en kruispunten",
  titleFr:
    "Priorité et carrefours",
  descriptionEn:
    "English description",
  descriptionAr:
    "شرح عربي",
  descriptionNl:
    "Nederlandse beschrijving",
  descriptionFr:
    "Description française",
  displayOrder: 1,
  estimatedMinutes: 12,
  pages: [
    {
      id: 11,
      pageNumber: 1,
      titleEn:
        "First page",
      titleAr:
        "الصفحة الأولى",
      titleNl:
        "Eerste pagina",
      titleFr:
        "Première page",
      contentEn:
        "Page content",
      contentAr:
        "محتوى الصفحة",
      contentNl:
        "Pagina-inhoud",
      contentFr:
        "Contenu de la page",
      imageUrl:
        "/images/lessons/TH01/page-1.png",
    },
  ],
};

describe(
  "LessonDetailClient page images",
  () => {
    beforeEach(() => {
      mockLessonId = "TH01";
      mockLanguage = "en";
    });
    it(
      "renders the page image when imageUrl is present",
      () => {
        render(
          <LessonDetailClient
            initialLesson={lesson}
            initialLessons={[]}
          />,
        );

        const image =
          screen.getByRole(
            "img",
            {
              name:
                "Priority and intersections — First page",
            },
          );

        expect(
          image,
        ).toBeInTheDocument();

        expect(image).toHaveAttribute(
          "src",
          "/images/lessons/TH01/page-1.png",
        );
        expect(image).toHaveAttribute(
          "alt",
          "Priority and intersections — First page",
        );
      },
    );

    it(
      "does not render a page image when imageUrl is null",
      () => {
        const lessonWithoutImage: LessonDetail = {
          ...lesson,
          pages: [
            {
              ...lesson.pages[0],
              imageUrl: null,
            },
          ],
        };

        render(
          <LessonDetailClient
            initialLesson={
              lessonWithoutImage
            }
            initialLessons={[]}
          />,
        );

        expect(
          screen.queryByRole(
            "img",
            {
              name:
                "Priority and intersections — First page",
            },
          ),
        ).not.toBeInTheDocument();
      },
    );

    it("adds the parking H2 above the existing Dutch page seven content", () => {
      mockLessonId = "les-25";
      mockLanguage = "nl";
      render(
        <LessonDetailClient
          initialLesson={{
            ...lesson,
            lessonCode: "les-25",
            pages: [{
              ...lesson.pages[0],
              pageNumber: 7,
              titleNl: "Bestaande paginatitel",
              contentNl: "Bestaande uitleg over verboden plaatsen.",
            }],
          }}
          initialLessons={[]}
        />,
      );

      expect(screen.getByRole("heading", { name: "Verboden parkeren", level: 2 })).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: "Bestaande paginatitel", level: 2 })).toBeInTheDocument();
      expect(screen.getByText("Bestaande uitleg over verboden plaatsen.")).toBeInTheDocument();
    });

    const colorOrder = "ما هو ترتيب ألوان الإشارة الضوئية العمودية؟ في الإشارة الضوئية العمودية يكون الضوء الأحمر في الأعلى، والبرتقالي الأصفر في الوسط، والأخضر في الأسفل. أي أن الترتيب من الأعلى إلى الأسفل هو: أحمر، برتقالي، أخضر.";

    it("places the Arabic signal color order once before the existing first-page content", () => {
      mockLessonId = "les-19";
      mockLanguage = "ar";
      render(
        <LessonDetailClient
          initialLesson={{
            ...lesson,
            lessonCode: "les-19",
            pages: [{
              ...lesson.pages[0],
              titleAr: "الضوء الأحمر والأخضر: أين يجب أن تتوقف",
              contentAr: "ماذا يعني الضوء الأحمر والأخضر وأين يجب أن تتوقف",
            }],
          }}
          initialLessons={[]}
        />,
      );

      const section = document.getElementById("section-1");
      expect(section).not.toBeNull();
      expect(within(section!).getByRole("heading", { name: "الضوء الأحمر والأخضر: أين يجب أن تتوقف", level: 2 })).toBeInTheDocument();
      expect(within(section!).getAllByText(colorOrder)).toHaveLength(1);
      expect(Array.from(section!.querySelectorAll("p")).map((paragraph) => paragraph.textContent)).toEqual([
        colorOrder,
        "ماذا يعني الضوء الأحمر والأخضر وأين يجب أن تتوقف",
      ]);
    });

    it.each(["nl", "fr", "en"])("does not add the Arabic color order to %s les-19", (language) => {
      mockLessonId = "les-19";
      mockLanguage = language;
      render(<LessonDetailClient initialLesson={{ ...lesson, lessonCode: "les-19" }} initialLessons={[]} />);
      expect(screen.queryByText(colorOrder)).not.toBeInTheDocument();
    });

    it("does not add the signal color order to another Arabic lesson", () => {
      mockLessonId = "les-14";
      mockLanguage = "ar";
      render(<LessonDetailClient initialLesson={{ ...lesson, lessonCode: "les-14" }} initialLessons={[]} />);
      expect(screen.queryByText(colorOrder)).not.toBeInTheDocument();
    });

    it("changes only the Arabic tram H2 on les-16 page seven", () => {
      mockLessonId = "les-16";
      mockLanguage = "ar";
      render(
        <LessonDetailClient
          initialLesson={{
            ...lesson,
            lessonCode: "les-16",
            pages: [{ ...lesson.pages[0], pageNumber: 7, titleAr: "تجاوز الترام", contentAr: "كيف يتم تجاوز الترام؟" }],
          }}
          initialLessons={[]}
        />,
      );

      const section = document.getElementById("section-7");
      expect(section).not.toBeNull();
      expect(within(section!).getByRole("heading", { name: "متى يُسمح بتجاوز الترام من جهة اليسار؟", level: 2 })).toBeInTheDocument();
      expect(within(section!).getByText("كيف يتم تجاوز الترام؟")).toBeInTheDocument();
    });

    it.each([
      ["les-16", "ar", 7, { titleAr: "عنوان عدّله المشرف", contentAr: "نص" }, "متى يُسمح بتجاوز الترام من جهة اليسار؟"],
      ["les-19", "ar", 1, { contentAr: `${colorOrder}\nنص عدّله المشرف` }, colorOrder],
      ["les-25", "nl", 7, { contentNl: "Verboden parkeren\nTekst van de beheerder." }, "Verboden parkeren"],
    ] as const)("lets the published %s page win over its hardcoded fallback", (code, language, pageNumber, published, text) => {
      mockLessonId = code;
      mockLanguage = language;
      render(
        <LessonDetailClient
          initialLesson={{ ...lesson, lessonCode: code, pages: [{ ...lesson.pages[0], pageNumber, ...published }] }}
          initialLessons={[]}
        />,
      );

      const section = document.getElementById(`section-${pageNumber}`)!;
      const occurrences = Array.from(section.querySelectorAll("h2, p")).filter((node) => node.textContent === text);
      expect(occurrences).toHaveLength(code === "les-16" ? 0 : 1);
      if (code === "les-16") expect(within(section).getByRole("heading", { name: "عنوان عدّله المشرف", level: 2 })).toBeInTheDocument();
      if (code === "les-25") expect(section.querySelectorAll("h2")).toHaveLength(1);
    });
  },
);
