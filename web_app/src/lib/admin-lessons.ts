import { apiClient } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/constants";

export type LessonEditorState =
  | "PUBLISHED"
  | "PUBLISHED_WITH_DRAFT"
  | "UNPUBLISHED"
  | "UNPUBLISHED_WITH_DRAFT";

export interface AdminLessonSummary {
  id: number;
  lessonCode: string;
  titleAr: string;
  titleNl: string;
  titleFr: string;
  titleEn: string;
  active: boolean;
  editorState: LessonEditorState;
  displayOrder: number;
  estimatedMinutes: number;
  pageCount: number;
  currentVersion: number;
  hasDraft: boolean;
  draftRevision: number | null;
  categoryCount: number;
  mediaCount: number;
  updatedAt: string;
}

export interface AdminLessonDocumentLanguageMap {
  ar: string | null;
  nl: string | null;
  fr: string | null;
  en: string | null;
}

export interface AdminLessonDocumentPage {
  pageId?: number | null;
  pageNumber: number;
  imageAssetId?: number | null;
  title: {
    ar: string;
    nl: string;
    fr: string;
    en: string;
  };
  content: AdminLessonDocumentLanguageMap;
}

export interface AdminLessonSeoFields extends Record<string, unknown> {
  title?: string | null;
  description?: string | null;
}

export interface AdminLessonDocument {
  schemaVersion: 1;
  lesson: {
    lessonCode: string;
    title: {
      ar: string;
      nl: string;
      fr: string;
      en: string;
    };
    description: AdminLessonDocumentLanguageMap;
    icon: string | null;
    displayOrder: number;
    estimatedMinutes: number;
    isActive: boolean;
  };
  pages: AdminLessonDocumentPage[];
  structuredSections: unknown[];
  seo: {
    ar: AdminLessonSeoFields;
    nl: AdminLessonSeoFields;
    fr: AdminLessonSeoFields;
    en: AdminLessonSeoFields;
  };
  media: unknown[];
  categoryLinks: unknown[];
}

export interface AdminLessonDraft {
  lessonId: number;
  baseVersionNumber: number;
  revision: number;
  document: AdminLessonDocument;
  createdByUserId: number | null;
  updatedByUserId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminLessonVersion {
  id: number;
  versionNumber: number;
  source: string;
  changeNote: string | null;
  publishedByUserId: number | null;
  publishedAt: string;
}

export interface AdminLessonCategory {
  id: number;
  code: string;
  nameAr: string;
  nameNl: string;
  nameFr: string;
  nameEn: string;
  displayOrder: number;
}

export interface AdminLessonCategoryLink {
  categoryId: number;
  code: string;
  nameAr: string;
  nameNl: string;
  nameFr: string;
  nameEn: string;
  primary: boolean;
  displayOrder: number;
}

export interface AdminLessonMediaAsset {
  id: number;
  storageKey: string;
  storageProvider: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  sha256: string | null;
  status: string;
  uploadedByUserId: number | null;
  createdAt: string;
  archivedAt: string | null;
}

export interface AdminLessonDetail {
  id: number;
  lessonCode: string;
  titleAr: string;
  titleNl: string;
  titleFr: string;
  titleEn: string;
  active: boolean;
  displayOrder: number;
  estimatedMinutes: number;
  pageCount: number;
  currentVersion: number;
  publishedDocument: AdminLessonDocument;
  draft: AdminLessonDraft | null;
  categoryLinks: AdminLessonCategoryLink[];
  mediaAssets: AdminLessonMediaAsset[];
  versions: AdminLessonVersion[];
  /** False when the public text differs from the latest saved version. */
  versionConsistent?: boolean;
}

export interface CreateAdminLessonPageRequest {
  titleAr: string;
  titleNl: string;
  titleFr: string;
  titleEn: string;
  contentAr?: string;
  contentNl?: string;
  contentFr?: string;
  contentEn?: string;
}

export interface CreateAdminLessonRequest {
  lessonCode: string;
  titleAr: string;
  titleNl: string;
  titleFr: string;
  titleEn: string;
  descriptionAr?: string;
  descriptionNl?: string;
  descriptionFr?: string;
  descriptionEn?: string;
  icon?: string;
  displayOrder: number;
  estimatedMinutes: number;
  page: CreateAdminLessonPageRequest;
}

export async function createAdminLesson(
  request: CreateAdminLessonRequest,
): Promise<AdminLessonDetail> {
  const { data } = await apiClient.post<AdminLessonDetail>(
    API_ENDPOINTS.ADMIN.LESSONS.CREATE,
    request,
  );

  return data;
}

export async function getAdminLessons(): Promise<AdminLessonSummary[]> {
  const { data } = await apiClient.get<AdminLessonSummary[]>(
    API_ENDPOINTS.ADMIN.LESSONS.LIST,
  );

  return data;
}

export async function getAdminLesson(
  idOrCode: number | string,
): Promise<AdminLessonDetail> {
  const { data } = await apiClient.get<AdminLessonDetail>(
    API_ENDPOINTS.ADMIN.LESSONS.DETAIL(idOrCode),
  );

  return data;
}

export async function getAdminLessonVersions(
  idOrCode: number | string,
): Promise<AdminLessonVersion[]> {
  const { data } = await apiClient.get<AdminLessonVersion[]>(
    API_ENDPOINTS.ADMIN.LESSONS.VERSIONS(
      idOrCode,
    ),
  );

  return data;
}
export async function getOrCreateAdminLessonDraft(
  idOrCode: number | string,
): Promise<AdminLessonDraft> {
  const { data } =
    await apiClient.post<AdminLessonDraft>(
      API_ENDPOINTS.ADMIN.LESSONS.DRAFT(
        idOrCode,
      ),
    );

  return data;
}
export async function uploadAdminLessonMedia(
  idOrCode: number | string,
  file: File,
  filename?: string,
): Promise<AdminLessonMediaAsset> {
  const formData =
    new FormData();

  formData.append(
    "file",
    file,
  );

  if (filename?.trim()) {
    formData.append(
      "filename",
      filename.trim(),
    );
  }

  const { data } =
    await apiClient.post<AdminLessonMediaAsset>(
      API_ENDPOINTS.ADMIN.LESSONS.MEDIA(
        idOrCode,
      ),
      formData,
      {
        headers: {
          "Content-Type":
            "multipart/form-data",
        },
      },
    );

  return data;
}

export async function purgeAdminLessonMedia(
  assetId: number,
): Promise<AdminLessonDraft | null> {
  const { data } = await apiClient.delete<AdminLessonDraft | null>(
    API_ENDPOINTS.ADMIN.LESSONS.PURGE_MEDIA(
      assetId,
    ),
  );

  return data;
}

export interface SaveAdminLessonDraftRequest {
  expectedRevision: number;
  document: AdminLessonDocument;
}

export async function saveAdminLessonDraft(
  idOrCode: number | string,
  request: SaveAdminLessonDraftRequest,
): Promise<AdminLessonDraft> {
  const { data } =
    await apiClient.put<AdminLessonDraft>(
      API_ENDPOINTS.ADMIN.LESSONS.DRAFT(
        idOrCode,
      ),
      request,
    );

  return data;
}

/** Throws away the open draft (published history and uploaded files stay). */
export async function discardAdminLessonDraft(
  idOrCode: number | string,
  expectedRevision: number,
): Promise<void> {
  await apiClient.delete(
    API_ENDPOINTS.ADMIN.LESSONS.DISCARD_DRAFT(idOrCode),
    { params: { expectedRevision } },
  );
}

/** Adopts the current public content as the next version (no-op when consistent). */
export async function reconcileAdminLesson(
  idOrCode: number | string,
  changeNote?: string,
): Promise<AdminLessonVersion> {
  const { data } = await apiClient.post<AdminLessonVersion>(
    API_ENDPOINTS.ADMIN.LESSONS.RECONCILE(idOrCode),
    changeNote ? { changeNote } : {},
  );

  return data;
}

/** Copies an earlier version's text and SEO into a new draft; publishing it adds a new version. */
export async function restoreAdminLessonVersion(
  idOrCode: number | string,
  versionNumber: number,
): Promise<AdminLessonDraft> {
  const { data } = await apiClient.post<AdminLessonDraft>(
    API_ENDPOINTS.ADMIN.LESSONS.RESTORE_VERSION(idOrCode, versionNumber),
  );

  return data;
}

export interface PublishAdminLessonRequest {
  expectedRevision: number;
  changeNote: string | null;
}

export async function publishAdminLesson(
  idOrCode: number | string,
  request: PublishAdminLessonRequest,
): Promise<AdminLessonVersion> {
  const { data } =
    await apiClient.post<AdminLessonVersion>(
      API_ENDPOINTS.ADMIN.LESSONS.PUBLISH(
        idOrCode,
      ),
      request,
    );

  return data;
}
