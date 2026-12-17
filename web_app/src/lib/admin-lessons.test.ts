import { apiClient } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/constants";
import {
  getAdminLessonVersions,
  publishAdminLesson,
  reconcileAdminLesson,
  restoreAdminLessonVersion,
  saveAdminLessonDraft,
  type AdminLessonDocument,
  type AdminLessonDraft,
  type AdminLessonVersion,
  type PublishAdminLessonRequest,
  type SaveAdminLessonDraftRequest,
} from "@/lib/admin-lessons";

jest.mock("@/lib/api", () => ({
  apiClient: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
  },
}));

const mockedGet =
  apiClient.get as jest.Mock;
const mockedPut =
  apiClient.put as jest.Mock;
const mockedPost =
  apiClient.post as jest.Mock;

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
      en: "Updated English description",
    },

    icon: null,
    displayOrder: 1,
    estimatedMinutes: 12,
    isActive: true,
  },

  pages: [
    {
      pageNumber: 1,

      title: {
        ar: "الصفحة الأولى",
        nl: "Eerste pagina",
        fr: "Première page",
        en: "First page",
      },

      content: {
        ar: "محتوى",
        nl: "Inhoud",
        fr: "Contenu",
        en: "Updated page content",
      },

    },
  ],

  structuredSections: [],

  seo: {
    ar: {},
    nl: {},
    fr: {},
    en: {},
  },

  media: [],
  categoryLinks: [],
};

const request: SaveAdminLessonDraftRequest = {
  expectedRevision: 4,
  document,
};

const response: AdminLessonDraft = {
  lessonId: 1,
  baseVersionNumber: 2,
  revision: 5,
  document,
  createdByUserId: 1,
  updatedByUserId: 1,
  createdAt: "2026-09-24T08:00:00Z",
  updatedAt: "2026-09-24T08:30:00Z",
};

describe("admin lesson draft contract", () => {
  beforeEach(() => {
    mockedGet.mockReset();
    mockedPut.mockReset();
    mockedPost.mockReset();
  });

  it("sends expectedRevision and the complete document to the draft endpoint", async () => {
    mockedPut.mockResolvedValue({
      data: response,
    });

    await expect(
      saveAdminLessonDraft(
        "TH01",
        request,
      ),
    ).resolves.toEqual(
      response,
    );

    expect(
      mockedPut,
    ).toHaveBeenCalledTimes(1);

    expect(
      mockedPut,
    ).toHaveBeenCalledWith(
      API_ENDPOINTS.ADMIN.LESSONS.DRAFT(
        "TH01",
      ),
      request,
    );

    const sentRequest =
      mockedPut.mock.calls[0][1] as SaveAdminLessonDraftRequest;

    expect(
      sentRequest.expectedRevision,
    ).toBe(4);

    expect(
      sentRequest.document.lesson.lessonCode,
    ).toBe("TH01");

    expect(
      sentRequest.document.lesson.title.en,
    ).toBe(
      "Priority and intersections",
    );

    expect(
      sentRequest.document.lesson.description.en,
    ).toBe(
      "Updated English description",
    );

    expect(
      sentRequest.document.pages[0].content.en,
    ).toBe(
      "Updated page content",
    );

    expect(
      sentRequest.document.structuredSections,
    ).toEqual([]);

    expect(
      sentRequest.document.seo,
    ).toEqual({
      ar: {},
      nl: {},
      fr: {},
      en: {},
    });

    expect(
      sentRequest.document.media,
    ).toEqual([]);

    expect(
      sentRequest.document.categoryLinks,
    ).toEqual([]);
  });

  it("publishes expectedRevision and changeNote to the publish endpoint", async () => {
    const publishRequest: PublishAdminLessonRequest = {
      expectedRevision: 5,
      changeNote: "Updated priority examples",
    };

    const publishResponse: AdminLessonVersion = {
      id: 10,
      versionNumber: 3,
      source: "ADMIN",
      changeNote: "Updated priority examples",
      publishedByUserId: 1,
      publishedAt: "2026-09-24T10:30:00Z",
    };

    mockedPost.mockResolvedValue({
      data: publishResponse,
    });

    await expect(
      publishAdminLesson(
        "TH01",
        publishRequest,
      ),
    ).resolves.toEqual(
      publishResponse,
    );

    expect(
      mockedPost,
    ).toHaveBeenCalledWith(
      API_ENDPOINTS.ADMIN.LESSONS.PUBLISH(
        "TH01",
      ),
      publishRequest,
    );
  });
  it("loads published version history from the dedicated versions endpoint", async () => {
    const versions: AdminLessonVersion[] = [
      {
        id: 9,
        versionNumber: 3,
        source: "ADMIN",
        changeNote: "Updated priority examples",
        publishedByUserId: 1,
        publishedAt: "2026-09-24T10:00:00Z",
      },
    ];

    mockedGet.mockResolvedValue({
      data: versions,
    });

    await expect(
      getAdminLessonVersions(
        "TH01",
      ),
    ).resolves.toEqual(
      versions,
    );

    expect(
      mockedGet,
    ).toHaveBeenCalledWith(
      API_ENDPOINTS.ADMIN.LESSONS.VERSIONS(
        "TH01",
      ),
    );
  });
  it("posts reconcile and restore requests to the dedicated endpoints", async () => {
    mockedPost.mockResolvedValue({ data: { versionNumber: 2 } });

    await reconcileAdminLesson("les-5");
    expect(mockedPost).toHaveBeenLastCalledWith(
      API_ENDPOINTS.ADMIN.LESSONS.RECONCILE("les-5"),
      {},
    );

    await reconcileAdminLesson("les-5", "adopt");
    expect(mockedPost).toHaveBeenLastCalledWith(
      "/admin/lessons/les-5/reconcile",
      { changeNote: "adopt" },
    );

    await restoreAdminLessonVersion("les-5", 1);
    expect(mockedPost).toHaveBeenLastCalledWith(
      "/admin/lessons/les-5/versions/1/restore",
    );
  });
});
