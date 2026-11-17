export const PHOTO_BUCKET = "report-photos";

export const limits = {
  title: [5, 120],
  location: [3, 160],
  description: [20, 2000],
  photoBytes: 5 * 1024 * 1024,
  /** Submissions faster than this are almost certainly automated. */
  minFillMs: 3000,
} as const;

export const photoTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;

export type FieldName = "title" | "category" | "location" | "description" | "photo";

export type FormErrorCode =
  | "title"
  | "category"
  | "location"
  | "description"
  | "photoType"
  | "photoSize"
  | "generic"
  | "disabled"
  | "tooFast";

export type ReportFormState = {
  status: "idle" | "error";
  fieldErrors?: Partial<Record<FieldName, FormErrorCode>>;
  formError?: FormErrorCode;
  values?: { title: string; category: string; location: string; description: string };
};
