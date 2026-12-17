"use client";

import { editorialImageActionLabel } from "@/lib/editorial-ui-labels";
import EditorialConfirmDialog from "@/components/admin/marketing/EditorialConfirmDialog";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { FileImage, ImageIcon, Loader2, Trash2, Upload } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/contexts/language-context";
import { editorialCmsCopy } from "@/lib/editorial-cms-copy";
import { getApiErrorMessage } from "@/lib/api";
import type { EditorialArticleImageAsset } from "@/lib/marketing-admin";

type Translate = (
  key: string,
  variables?: Record<string, string | number>,
) => string;

type EditorialImageFocusKeywords = Partial<
  Record<"AR" | "NL" | "FR" | "EN", string | null>
>;

interface EditorialArticleImagePanelProps {
  articleId: number;
  suggestedFileName: string;
  focusKeywords?: EditorialImageFocusKeywords;
  image: EditorialArticleImageAsset | null;
  busy: boolean;
  t: Translate;
  onUpload: (articleId: number, formData: FormData) => Promise<void>;
  onRemove: (articleId: number) => Promise<void>;
}

interface ImageForm {
  altTextAr: string;
  altTextNl: string;
  altTextFr: string;
  altTextEn: string;
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const EMPTY_FOCUS_KEYWORDS: EditorialImageFocusKeywords = {};

function localization(
  image: EditorialArticleImageAsset | null,
  language: "AR" | "NL" | "FR" | "EN",
) {
  return image?.localizations.find((item) => item.language === language)?.altText ?? "";
}

function focusKeywordForm(
  focusKeywords: EditorialImageFocusKeywords,
): ImageForm {
  return {
    altTextAr: focusKeywords.AR?.trim() ?? "",
    altTextNl: focusKeywords.NL?.trim() ?? "",
    altTextFr: focusKeywords.FR?.trim() ?? "",
    altTextEn: focusKeywords.EN?.trim() ?? "",
  };
}

function initialForm(
  image: EditorialArticleImageAsset | null,
  keywords: ImageForm,
): ImageForm {
  return {
    altTextAr: localization(image, "AR") || keywords.altTextAr,
    altTextNl: localization(image, "NL") || keywords.altTextNl,
    altTextFr: localization(image, "FR") || keywords.altTextFr,
    altTextEn: localization(image, "EN") || keywords.altTextEn,
  };
}

function seoFileName(value: string, fallback: string) {
  const normalized = value
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-+/g, "-")
    .slice(0, 128);
  return normalized || fallback;
}

export default function EditorialArticleImagePanel(
  props: EditorialArticleImagePanelProps,
) {
  return (
    <EditorialArticleImagePanelContent
      key={`${props.articleId}:${props.image?.id ?? "empty"}`}
      {...props}
    />
  );
}

function EditorialArticleImagePanelContent({
  articleId,
  suggestedFileName,
  focusKeywords = EMPTY_FOCUS_KEYWORDS,
  image,
  busy,
  t,
  onUpload,
  onRemove,
}: EditorialArticleImagePanelProps) {
  const { language } = useLanguage();
  const copy = editorialCmsCopy(language);
  const imageActionLabel = editorialImageActionLabel(Boolean(image), language);
  const fileInputId = `editorial-image-file-${articleId}`;
  const keywordForm = useMemo(
    () => focusKeywordForm(focusKeywords),
    [focusKeywords],
  );
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const uploadInFlight = useRef(false);
  const operationBusy = busy || uploading;
  const [removeConfirmOpen, setRemoveConfirmOpen] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [form, setForm] = useState<ImageForm>(() => initialForm(image, keywordForm));
  const previousKeywordForm = useRef(keywordForm);

  useEffect(() => {
    const previous = previousKeywordForm.current;

    setForm((current) => ({
      altTextAr:
        !current.altTextAr.trim() || current.altTextAr === previous.altTextAr
          ? keywordForm.altTextAr
          : current.altTextAr,
      altTextNl:
        !current.altTextNl.trim() || current.altTextNl === previous.altTextNl
          ? keywordForm.altTextNl
          : current.altTextNl,
      altTextFr:
        !current.altTextFr.trim() || current.altTextFr === previous.altTextFr
          ? keywordForm.altTextFr
          : current.altTextFr,
      altTextEn:
        !current.altTextEn.trim() || current.altTextEn === previous.altTextEn
          ? keywordForm.altTextEn
          : current.altTextEn,
    }));

    previousKeywordForm.current = keywordForm;
  }, [keywordForm]);

  useEffect(() => {
    if (!previewUrl || typeof URL.revokeObjectURL !== "function") return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const hero = image?.variants.find((variant) => variant.type === "HERO") ?? null;
  const altText = localization(image, "AR") || localization(image, "EN");
  const storedFileName = useMemo(
    () => seoFileName(suggestedFileName || file?.name || "", `article-${articleId}`),
    [articleId, file?.name, suggestedFileName],
  );
  const valid = Boolean(
    file &&
      file.size <= MAX_UPLOAD_BYTES &&
      storedFileName &&
      form.altTextAr.trim() &&
      form.altTextNl.trim() &&
      form.altTextFr.trim() &&
      form.altTextEn.trim(),
  );
  const missingAltLanguages = (["AR", "NL", "FR", "EN"] as const).filter((locale) => {
    const field = `altText${locale[0]}${locale.slice(1).toLowerCase()}` as keyof ImageForm;
    return !form[field].trim();
  });

  const update = (field: keyof ImageForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const selectFile = (nextFile: File | null) => {
    if (nextFile && (busy || uploadInFlight.current)) return;
    setFileError(null);
    if (!nextFile) {
      setFile(null);
      setPreviewUrl(null);
      const input = document.getElementById(fileInputId);
      if (input instanceof HTMLInputElement) input.value = "";
      return;
    }
    if (!["image/jpeg", "image/png"].includes(nextFile.type)) {
      setFile(null);
      setPreviewUrl(null);
      setFileError(t("admin.marketing.editorial_image_invalid_type"));
      return;
    }
    if (nextFile.size > MAX_UPLOAD_BYTES) {
      setFile(null);
      setPreviewUrl(null);
      setFileError(t("admin.marketing.editorial_image_too_large"));
      return;
    }

    setFile(nextFile);
    setPreviewUrl(
      typeof URL.createObjectURL === "function" ? URL.createObjectURL(nextFile) : null,
    );
    if (missingAltLanguages.length === 0) void upload(nextFile);
  };

  const upload = async (selectedFile = file) => {
    if (!selectedFile || missingAltLanguages.length > 0 || busy || uploadInFlight.current) return;
    uploadInFlight.current = true;
    setUploading(true);
    setFileError(null);
    const data = new FormData();
    data.append("file", selectedFile);
    data.append(
      "metadata",
      new Blob(
        [
          JSON.stringify({
            storedFileName: seoFileName(suggestedFileName || selectedFile.name, `article-${articleId}`),
            altTextAr: form.altTextAr.trim(),
            altTextNl: form.altTextNl.trim(),
            altTextFr: form.altTextFr.trim(),
            altTextEn: form.altTextEn.trim(),
          }),
        ],
        { type: "application/json" },
      ),
    );
    try {
      await onUpload(articleId, data);
      selectFile(null);
    } catch (error) {
      setFileError(getApiErrorMessage(error, t("admin.marketing.action_failed")));
    } finally {
      uploadInFlight.current = false;
      setUploading(false);
    }
  };

  const remove = async () => {
    if (!image) return;
    try {
      await onRemove(articleId);
    } catch (error) {
      setFileError(getApiErrorMessage(error, t("admin.marketing.action_failed")));
    }
  };

  return (
    <section
      className="min-w-0 space-y-5 border-t border-border/50 pt-5"
      data-testid="editorial-article-image"
      aria-busy={operationBusy}
    >
      <header className="flex min-w-0 items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 text-primary">
          <ImageIcon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-foreground sm:text-lg">
            {copy.imageTitle}
          </h3>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-muted-foreground">
            {copy.imageDescription}
          </p>
        </div>
      </header>

      {image && hero ? (
        <div className="grid min-w-0 gap-4 rounded-2xl border border-primary/15 bg-primary/[0.025] p-4 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
          <div className="relative aspect-video min-w-0 overflow-hidden rounded-xl border border-border/50 bg-muted">
            <Image
              src={hero.publicPath}
              alt={altText}
              fill
              sizes="(max-width: 768px) 100vw, 304px"
              className="object-cover"
            />
          </div>
          <div className="flex min-w-0 flex-col justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{copy.imageAttached}</Badge>
                <Badge variant="outline">
                  {t("admin.marketing.editorial_image_variants", {
                    count: image.variants.length,
                  })}
                </Badge>
              </div>
              <p className="mt-3 break-words font-bold text-foreground">
                {image.originalFileName}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {image.originalWidth} × {image.originalHeight}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full gap-2 border-destructive/30 text-destructive hover:bg-destructive/5 sm:w-fit"
              onClick={() => setRemoveConfirmOpen(true)}
              disabled={operationBusy}
              aria-busy={operationBusy}
            >
              {busy ? <Loader2 className="animate-spin" /> : <Trash2 />}
              {t("admin.marketing.editorial_image_remove")}
            </Button>
          </div>
        </div>
      ) : !file ? (
        <div className="flex min-h-24 items-center justify-center rounded-2xl border border-dashed border-border/70 bg-muted/15 px-4 py-6 text-center text-sm font-semibold text-muted-foreground">
          {copy.imageEmpty}
        </div>
      ) : null}

      {file ? (
        <div className="space-y-2" data-testid="editorial-image-pending">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-bold text-foreground" role="status">
              {uploading ? copy.imageUploading : copy.imagePending}
            </p>
            <Button type="button" variant="ghost" size="icon" disabled={operationBusy}
              data-testid="editorial-image-clear-selection" title={copy.imageClearSelection}
              aria-label={copy.imageClearSelection} onClick={() => selectFile(null)}>
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
          {previewUrl ? <div className="relative aspect-video w-full max-w-2xl overflow-hidden rounded-2xl border border-primary/20 bg-muted shadow-sm">
            <Image
              src={previewUrl}
              alt={t("admin.marketing.editorial_image_preview")}
              fill
              unoptimized
              className="object-cover"
            />
          </div> : null}
        </div>
      ) : null}

      <div className="min-w-0 space-y-2">
        <span className="block text-sm font-bold text-foreground">
          {imageActionLabel}
        </span>
        <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="relative min-w-0">
            <FileImage className="pointer-events-none absolute start-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              id={fileInputId}
              data-testid="editorial-image-file-input"
              aria-label={imageActionLabel}
              type="file"
              accept="image/jpeg,image/png"
              disabled={operationBusy}
              className="h-12 w-full ps-10 file:me-3 file:h-9 file:font-bold"
              onChange={(event) => selectFile(event.target.files?.[0] ?? null)}
            />
          </div>
          <Button
            data-testid="editorial-image-upload-action"
            type="button"
            onClickCapture={(event) => {
              if (!file) {
                event.preventDefault();
                event.stopPropagation();
                document.getElementById(fileInputId)?.click();
              }
            }}
            className="h-12 min-w-40 gap-2 px-5"
            onClick={() => void upload()}
            disabled={operationBusy || (Boolean(file) && !valid)}
            aria-busy={operationBusy}
          >
            {operationBusy ? <Loader2 className="animate-spin" /> : <Upload />}
            {imageActionLabel}
          </Button>
        </div>
        {fileError ? (
          <p role="alert" className="text-xs font-semibold text-destructive">{fileError}</p>
        ) : (
          <p className="text-xs text-muted-foreground">{copy.imageFileHint}</p>
        )}
        {file && missingAltLanguages.length > 0 ? (
          <p role="status" data-testid="editorial-image-missing-alt" className="text-sm font-semibold text-destructive">
            {copy.imageMissingAlt(missingAltLanguages.join(", "))}
          </p>
        ) : null}
      </div>

      <div className="rounded-2xl border border-border/50 bg-card/60 p-4 sm:p-5">
        <div className="mb-4">
          <h4 className="font-semibold text-foreground">{copy.altTitle}</h4>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            {copy.altDescription}
          </p>
        </div>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          {(["AR", "NL", "FR", "EN"] as const).map((locale) => {
            const field = `altText${locale[0]}${locale.slice(1).toLowerCase()}` as keyof ImageForm;
            const altLabel = `${t("admin.marketing.editorial_image_alt")} ${locale}`;

            return (
              <ImageField
                key={locale}
                label={altLabel}
              >
                <Input
                  required
                  name={`articleImageAlt${locale}`}
                  aria-label={altLabel}
                  dir={locale === "AR" ? "rtl" : "ltr"}
                  value={form[field]}
                  maxLength={500}
                  disabled={operationBusy}
                  onChange={(event) => update(field, event.target.value)}
                />
              </ImageField>
            );
          })}
        </div>
      </div>
          <EditorialConfirmDialog
        open={removeConfirmOpen}
        title={t("admin.marketing.editorial_image_remove_title")}
        description={t("admin.marketing.editorial_image_remove_confirm")}
        confirmLabel={t("admin.marketing.editorial_image_remove_confirm_label")}
        cancelLabel={t("admin.marketing.cancel")}
        direction={language.toLowerCase() === "ar" ? "rtl" : "ltr"}
        destructive
        busy={operationBusy}
        onOpenChange={setRemoveConfirmOpen}
        onConfirm={() => {
          setRemoveConfirmOpen(false);
          void remove();
        }}
      />

</section>
  );
}

function ImageField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="min-w-0 space-y-1.5 text-sm font-semibold">
      <span className="block break-words text-muted-foreground">
        {label}
        <span aria-hidden="true" className="text-destructive"> *</span>
      </span>
      {children}
    </label>
  );
}
