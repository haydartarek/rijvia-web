import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import LessonDraftEditor from "./LessonDraftEditor";
import {
  purgeAdminLessonMedia,
  saveAdminLessonDraft,
} from "@/lib/admin-lessons";
import type {
  AdminLessonDocument,
  AdminLessonDraft,
  AdminLessonMediaAsset,
} from "@/lib/admin-lessons";

jest.mock("@/lib/admin-lessons", () => ({
  saveAdminLessonDraft:
    jest.fn(),
  purgeAdminLessonMedia:
    jest.fn(),
}));

jest.mock("@/lib/api", () => ({
  logApiError:
    jest.fn(),
}));

jest.mock(
  "@/contexts/language-context",
  () => {
    const translate =
      (key: string) => key;

    return {
      useLanguage: () => ({
        t: translate,
        language: "en",
        isRTL: false,
      }),
    };
  },
);

const mockedSaveAdminLessonDraft =
  saveAdminLessonDraft as jest.MockedFunction<
    typeof saveAdminLessonDraft
  >;

const mockedPurgeAdminLessonMedia =
  purgeAdminLessonMedia as jest.MockedFunction<
    typeof purgeAdminLessonMedia
  >;

const document: AdminLessonDocument = {
  schemaVersion: 1,

  lesson: {
    lessonCode: "TH01",

    title: {
      ar: "الأولوية والتقاطعات",
      nl: "Voorrang en kruispunten",
      fr: "Priorité et carrefours",
      en: "Priority and intersections",
    },

    description: {
      ar: "شرح عربي",
      nl: "Nederlandse beschrijving",
      fr: "Description française",
      en: "English description",
    },

    icon: null,
    displayOrder: 1,
    estimatedMinutes: 12,
    isActive: true,
  },

  pages: [
    {
      pageId: 101,
      pageNumber: 1,

      title: {
        ar: "الصفحة الأولى",
        nl: "Eerste pagina",
        fr: "Première page",
        en: "First page",
      },

      content: {
        ar: "محتوى عربي",
        nl: "Nederlandse inhoud",
        fr: "Contenu français",
        en: "English content",
      },

    },
  ],

  structuredSections: [
    {
      type: "future-section",
      keep: true,
    },
  ],

  seo: {
    ar: {},
    nl: {},
    fr: {},
    en: {
      futureValue: "keep-me",
    },
  },

  media: [
    {
      futureMedia:
        "keep-me",
    },
  ],

  categoryLinks: [],
};

const draft: AdminLessonDraft = {
  lessonId: 1,
  baseVersionNumber: 2,
  revision: 4,
  document,
  createdByUserId: 1,
  updatedByUserId: 1,
  createdAt:
    "2026-09-24T08:00:00Z",
  updatedAt:
    "2026-09-24T08:30:00Z",
};

describe(
  "LessonDraftEditor",
  () => {
    beforeEach(() => {
      mockedSaveAdminLessonDraft.mockReset();
      mockedPurgeAdminLessonMedia.mockReset();
    });

    it(
      "gives each hidden page image file input an accessible name",
      () => {
        const { container } = render(
          <LessonDraftEditor
            idOrCode="TH01"
            draft={draft}
            mediaAssets={[]}
            onSaved={jest.fn()}
          />,
        );

        const inputs = container.querySelectorAll<HTMLInputElement>(
          'input[type="file"]',
        );
        expect(inputs.length).toBeGreaterThan(0);
        inputs.forEach((input, index) => {
          expect(input).toHaveAttribute(
            "aria-label",
            `admin.lessons.editor.upload_image ${index + 1}`,
          );
        });
      },
    );

    it(
      "permanently deletes a page image through the admin purge endpoint",
      async () => {
        const asset: AdminLessonMediaAsset = {
          id: 9,
          storageKey: "lessons/TH01/page-1.png",
          storageProvider: "LOCAL",
          originalFilename: "page-1.png",
          mimeType: "image/png",
          sizeBytes: 10,
          width: null,
          height: null,
          sha256: null,
          status: "ACTIVE",
          uploadedByUserId: 1,
          createdAt: "2026-09-24T08:00:00Z",
          archivedAt: null,
        };
        const imageDocument: AdminLessonDocument = {
          ...document,
          pages: document.pages.map((page) => ({
            ...page,
            imageAssetId: 9,
          })),
        };
        const imageDraft: AdminLessonDraft = {
          ...draft,
          document: imageDocument,
        };
        const purgedDraft: AdminLessonDraft = {
          ...imageDraft,
          revision: 5,
          document: {
            ...imageDocument,
            pages: imageDocument.pages.map((page) => ({
              ...page,
              imageAssetId: null,
            })),
          },
        };
        const onSaved = jest.fn();
        mockedPurgeAdminLessonMedia.mockResolvedValue(purgedDraft);
        render(
          <LessonDraftEditor
            idOrCode="TH01"
            draft={imageDraft}
            mediaAssets={[asset]}
            onSaved={onSaved}
          />,
        );

        fireEvent.click(
          screen.getByRole("button", {
            name: "admin.lessons.editor.delete_image_permanently",
          }),
        );

        const deleteActions = screen.getAllByRole("button", {
          name: "admin.lessons.editor.delete_image_permanently",
        });
        fireEvent.click(deleteActions[deleteActions.length - 1]);

        await waitFor(() => {
          expect(mockedPurgeAdminLessonMedia).toHaveBeenCalledWith(9);
          expect(onSaved).toHaveBeenCalledWith(purgedDraft);
        });
      },
    );

    it(
      "keeps other local page images when a purge response contains an older document",
      async () => {
        const baseAsset: AdminLessonMediaAsset = {
          id: 9,
          storageKey: "lessons/TH01/page-2.png",
          storageProvider: "LOCAL",
          originalFilename: "page-2.png",
          mimeType: "image/png",
          sizeBytes: 10,
          width: null,
          height: null,
          sha256: null,
          status: "ACTIVE",
          uploadedByUserId: 1,
          createdAt: "2026-09-24T08:00:00Z",
          archivedAt: null,
        };

        const mediaAssets: AdminLessonMediaAsset[] = [
          {
            ...baseAsset,
            id: 8,
            storageKey: "lessons/TH01/page-1.png",
            originalFilename: "page-1.png",
          },
          baseAsset,
          {
            ...baseAsset,
            id: 10,
            storageKey: "lessons/TH01/page-3.png",
            originalFilename: "page-3.png",
          },
        ];

        const basePage =
          document.pages[0];

        const imageDocument: AdminLessonDocument = {
          ...document,
          pages: [
            {
              ...basePage,
              pageNumber: 1,
              imageAssetId: 8,
            },
            {
              ...basePage,
              pageNumber: 2,
              imageAssetId: 9,
            },
            {
              ...basePage,
              pageNumber: 3,
              imageAssetId: 10,
            },
          ],
        };

        const imageDraft: AdminLessonDraft = {
          ...draft,
          document: imageDocument,
        };

        const stalePurgedDraft: AdminLessonDraft = {
          ...imageDraft,
          revision: 5,
          document: {
            ...imageDocument,
            pages:
              imageDocument.pages.map(
                (page) => ({
                  ...page,
                  imageAssetId: null,
                }),
              ),
          },
        };

        const onSaved =
          jest.fn();

        mockedPurgeAdminLessonMedia.mockResolvedValue(
          stalePurgedDraft,
        );

        const view =
          render(
            <LessonDraftEditor
              idOrCode="TH01"
              draft={imageDraft}
              mediaAssets={mediaAssets}
              onSaved={onSaved}
            />,
          );

        const initialDeleteButtons =
          screen.getAllByRole(
            "button",
            {
              name:
                "admin.lessons.editor.delete_image_permanently",
            },
          );

        expect(
          initialDeleteButtons,
        ).toHaveLength(3);

        fireEvent.click(
          initialDeleteButtons[1],
        );

        const confirmButtons =
          screen.getAllByRole(
            "button",
            {
              name:
                "admin.lessons.editor.delete_image_permanently",
            },
          );

        fireEvent.click(
          confirmButtons[
            confirmButtons.length - 1
          ],
        );

        await waitFor(() => {
          expect(
            mockedPurgeAdminLessonMedia,
          ).toHaveBeenCalledWith(9);

          expect(
            onSaved,
          ).toHaveBeenCalledWith(
            stalePurgedDraft,
          );
        });

        view.rerender(
          <LessonDraftEditor
            idOrCode="TH01"
            draft={stalePurgedDraft}
            mediaAssets={mediaAssets}
            onSaved={onSaved}
          />,
        );

        await waitFor(() => {
          expect(
            screen.getAllByRole(
              "button",
              {
                name:
                  "admin.lessons.editor.delete_image_permanently",
              },
            ),
          ).toHaveLength(2);
        });
      },
    );
    it(
      "edits content and saves the complete draft with the current revision",
      async () => {
        const onSaved =
          jest.fn();

        const savedDocument: AdminLessonDocument = {
          ...document,

          lesson: {
            ...document.lesson,

            description: {
              ...document.lesson.description,
              en:
                "Updated description",
            },
          },

          pages:
            document.pages.map(
              (page) => ({
                ...page,

                content: {
                  ...page.content,
                  en:
                    "Updated page content",
                },
              }),
            ),

          seo: {
            ...document.seo,
            en: {
              ...document.seo.en,
              title: "Approved English SEO title",
              description: "Approved English SEO description",
            },
          },
        };

        const savedDraft: AdminLessonDraft = {
          ...draft,
          revision: 5,
          document:
            savedDocument,
          updatedAt:
            "2026-09-24T08:40:00Z",
        };

        mockedSaveAdminLessonDraft
          .mockResolvedValue(
            savedDraft,
          );

        render(
          <LessonDraftEditor
            idOrCode="TH01"
            draft={draft}
            onSaved={onSaved}
          />,
        );

        fireEvent.change(
          screen.getByLabelText(
            "admin.lessons.editor.field_description",
          ),
          {
            target: {
              value:
                "Updated description",
            },
          },
        );

        fireEvent.change(
          screen.getByLabelText(
            "admin.lessons.editor.page_content 1",
          ),
          {
            target: {
              value:
                "Updated page content",
            },
          },
        );

        fireEvent.change(screen.getByLabelText("admin.lessons.editor.seo_title"), {
          target: { value: "Approved English SEO title" },
        });
        fireEvent.change(screen.getByLabelText("admin.lessons.editor.seo_description"), {
          target: { value: "Approved English SEO description" },
        });

        fireEvent.click(
          screen.getByRole(
            "button",
            {
              name:
                "admin.lessons.editor.save_draft",
            },
          ),
        );

        await waitFor(
          () => {
            expect(
              mockedSaveAdminLessonDraft,
            ).toHaveBeenCalledTimes(
              1,
            );
          },
        );

        const [
          calledId,
          calledRequest,
        ] =
          mockedSaveAdminLessonDraft
            .mock.calls[0];

        expect(
          calledId,
        ).toBe("TH01");

        expect(
          calledRequest.expectedRevision,
        ).toBe(4);

        expect(
          calledRequest.document.lesson.description.en,
        ).toBe(
          "Updated description",
        );

        expect(
          calledRequest.document.pages[0].content.en,
        ).toBe(
          "Updated page content",
        );

        expect(
          calledRequest.document.pages[0].pageId,
        ).toBe(101);

        expect(
          calledRequest.document.structuredSections,
        ).toEqual(
          document.structuredSections,
        );

        expect(calledRequest.document.seo).toEqual(savedDocument.seo);

        expect(
          calledRequest.document.media,
        ).toEqual(
          document.media,
        );

        expect(
          calledRequest.document.lesson.lessonCode,
        ).toBe("TH01");

        expect(
          calledRequest.document.lesson.title,
        ).toEqual(
          document.lesson.title,
        );

        expect(
          calledRequest.document.lesson.isActive,
        ).toBe(true);

        expect(
          await screen.findByText(
            "R5",
          ),
        ).toBeInTheDocument();

        expect(
          screen.getByRole(
            "status",
          ),
        ).toHaveTextContent(
          "admin.lessons.editor.saved_success",
        );

        expect(
          onSaved,
        ).toHaveBeenCalledWith(
          savedDraft,
        );
      },
    );

    it(
      "previews unsaved draft content without saving it",
      async () => {
        render(
          <LessonDraftEditor
            idOrCode="TH01"
            draft={draft}
            onSaved={jest.fn()}
          />,
        );

        fireEvent.change(
          screen.getByLabelText(
            "admin.lessons.editor.field_description",
          ),
          {
            target: {
              value:
                "Unsaved preview description",
            },
          },
        );

        fireEvent.click(
          screen.getByRole(
            "button",
            {
              name:
                "admin.lessons.preview.open",
            },
          ),
        );

        const previewDialog =
          await screen.findByRole(
            "dialog",
          );

        expect(
          within(
            previewDialog,
          ).getByText(
            "admin.lessons.preview.title",
          ),
        ).toBeInTheDocument();

        expect(
          within(
            previewDialog,
          ).getByText(
            "Unsaved preview description",
          ),
        ).toBeInTheDocument();

        expect(
          mockedSaveAdminLessonDraft,
        ).not.toHaveBeenCalled();
      },
    );

    it(
      "keeps local edits after a 409 conflict",
      async () => {
        const onSaved =
          jest.fn();

        mockedSaveAdminLessonDraft
          .mockRejectedValue({
            response: {
              status: 409,
            },
          });

        render(
          <LessonDraftEditor
            idOrCode="TH01"
            draft={draft}
            onSaved={onSaved}
          />,
        );

        const content =
          screen.getByLabelText(
            "admin.lessons.editor.page_content 1",
          );

        fireEvent.change(
          content,
          {
            target: {
              value:
                "My unsaved local edit",
            },
          },
        );

        fireEvent.click(
          screen.getByRole(
            "button",
            {
              name:
                "admin.lessons.editor.save_draft",
            },
          ),
        );

        expect(
          await screen.findByText(
            "admin.lessons.editor.conflict_title",
          ),
        ).toBeInTheDocument();

        expect(
          content,
        ).toHaveValue(
          "My unsaved local edit",
        );

        expect(
          screen.getByText(
            "R4",
          ),
        ).toBeInTheDocument();

        expect(
          onSaved,
        ).not.toHaveBeenCalled();

        expect(
          screen.getByRole(
            "button",
            {
              name:
                "admin.lessons.editor.save_draft",
            },
          ),
        ).toBeDisabled();
      },
    );

    it(
      "uses RTL only for Arabic content fields",
      () => {
        render(
          <LessonDraftEditor
            idOrCode="TH01"
            draft={draft}
            onSaved={jest.fn()}
          />,
        );

        const description =
          screen.getByLabelText(
            "admin.lessons.editor.field_description",
          );

        expect(
          description,
        ).toHaveAttribute(
          "dir",
          "ltr",
        );

        fireEvent.click(
          screen.getByRole(
            "button",
            {
              name:
                "admin.lessons.editor.language_ar",
            },
          ),
        );

        expect(
          description,
        ).toHaveAttribute(
          "dir",
          "rtl",
        );

        expect(
          description,
        ).toHaveValue(
          "شرح عربي",
        );
      },
    );

    it(
      "reports dirty state to its parent",
      () => {
        const onDirtyChange =
          jest.fn();

        const {
          unmount,
        } = render(
          <LessonDraftEditor
            idOrCode="TH01"
            draft={draft}
            onSaved={jest.fn()}
            onDirtyChange={
              onDirtyChange
            }
          />,
        );

        expect(
          onDirtyChange,
        ).toHaveBeenCalledWith(
          false,
        );

        fireEvent.change(
          screen.getByLabelText(
            "admin.lessons.editor.field_description",
          ),
          {
            target: {
              value:
                "Unsaved description",
            },
          },
        );

        expect(
          onDirtyChange,
        ).toHaveBeenLastCalledWith(
          true,
        );

        unmount();

        expect(
          onDirtyChange,
        ).toHaveBeenLastCalledWith(
          false,
        );
      },
    );

    it(
      "edits only allowed lesson metadata",
      async () => {
        const onSaved =
          jest.fn();

        const savedDocument:
          AdminLessonDocument = {
            ...document,

            lesson: {
              ...document.lesson,
              icon:
                "road-sign",
              displayOrder: 7,
              estimatedMinutes: 18,
            },
          };

        const savedDraft:
          AdminLessonDraft = {
            ...draft,
            revision: 5,
            document:
              savedDocument,
          };

        mockedSaveAdminLessonDraft
          .mockResolvedValue(
            savedDraft,
          );

        render(
          <LessonDraftEditor
            idOrCode="TH01"
            draft={draft}
            onSaved={onSaved}
          />,
        );

        fireEvent.change(
          screen.getByLabelText(
            "admin.lessons.editor.field_icon",
          ),
          {
            target: {
              value:
                "road-sign",
            },
          },
        );

        fireEvent.change(
          screen.getByLabelText(
            "admin.lessons.editor.field_display_order",
          ),
          {
            target: {
              value: "7",
            },
          },
        );

        fireEvent.change(
          screen.getByLabelText(
            "admin.lessons.editor.field_estimated_minutes",
          ),
          {
            target: {
              value: "18",
            },
          },
        );

        fireEvent.click(
          screen.getByRole(
            "button",
            {
              name:
                "admin.lessons.editor.save_draft",
            },
          ),
        );

        await waitFor(() => {
          expect(
            mockedSaveAdminLessonDraft,
          ).toHaveBeenCalledTimes(
            1,
          );
        });

        const request =
          mockedSaveAdminLessonDraft
            .mock.calls[0][1];

        expect(
          request.document.lesson.icon,
        ).toBe(
          "road-sign",
        );

        expect(
          request.document.lesson.displayOrder,
        ).toBe(7);

        expect(
          request.document.lesson.estimatedMinutes,
        ).toBe(18);

        expect(
          request.document.lesson.lessonCode,
        ).toBe(
          document.lesson.lessonCode,
        );

        expect(
          request.document.lesson.title,
        ).toEqual(
          document.lesson.title,
        );

        expect(
          request.document.lesson.isActive,
        ).toBe(
          document.lesson.isActive,
        );

        expect(
          request.document.structuredSections,
        ).toEqual(
          document.structuredSections,
        );

        expect(
          request.document.seo,
        ).toEqual(
          document.seo,
        );

        expect(
          request.document.media,
        ).toEqual(
          document.media,
        );
      },
    );

    it(
      "keeps save confirmation after parent receives saved draft",
      async () => {
        const onSaved =
          jest.fn();

        const savedDocument:
          AdminLessonDocument = {
            ...document,

            lesson: {
              ...document.lesson,

              description: {
                ...document.lesson.description,
                en:
                  "Saved parent echo",
              },
            },
          };

        const savedDraft:
          AdminLessonDraft = {
            ...draft,
            revision: 5,
            document:
              savedDocument,
        };

        mockedSaveAdminLessonDraft
          .mockResolvedValue(
            savedDraft,
          );

        const {
          rerender,
        } = render(
          <LessonDraftEditor
            idOrCode="TH01"
            draft={draft}
            onSaved={onSaved}
          />,
        );

        fireEvent.change(
          screen.getByLabelText(
            "admin.lessons.editor.field_description",
          ),
          {
            target: {
              value:
                "Saved parent echo",
            },
          },
        );

        fireEvent.click(
          screen.getByRole(
            "button",
            {
              name:
                "admin.lessons.editor.save_draft",
            },
          ),
        );

        await waitFor(() => {
          expect(
            onSaved,
          ).toHaveBeenCalledWith(
            savedDraft,
          );
        });

        rerender(
          <LessonDraftEditor
            idOrCode="TH01"
            draft={savedDraft}
            onSaved={onSaved}
          />,
        );

        expect(
          screen.getByRole(
            "status",
          ),
        ).toHaveTextContent(
          "admin.lessons.editor.saved_success",
        );

        expect(
          screen.getByText(
            "R5",
          ),
        ).toBeInTheDocument();
      },
    );
  },
);
