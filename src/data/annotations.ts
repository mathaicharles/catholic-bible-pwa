export interface VerseAnnotationDraft {
  translationId: string;
  translationName: string;
  bookId: string;
  bookName: string;
  chapterNumber: number;
  verseNumber: number;
  text: string;
  bookmarked: boolean;
  highlighted: boolean;
  note: string;
}

export interface VerseAnnotation extends VerseAnnotationDraft {
  id: string;
  updatedAt: string;
}

export class AnnotationStorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AnnotationStorageError";
  }
}

export const ANNOTATIONS_STORAGE_KEY = "catholic-bible:annotations:v1";

export function readAnnotations(storage?: Storage): VerseAnnotation[] {
  const target = getStorage(storage);
  let serialized: string | null;
  try {
    serialized = target.getItem(ANNOTATIONS_STORAGE_KEY);
  } catch {
    throw new AnnotationStorageError(
      "Saved verses could not be read from this browser's storage."
    );
  }
  if (serialized === null) return [];

  let value: unknown;
  try {
    value = JSON.parse(serialized);
  } catch {
    throw new AnnotationStorageError(
      "Saved verse data is damaged and was not changed."
    );
  }
  if (!Array.isArray(value) || !value.every(isVerseAnnotation)) {
    throw new AnnotationStorageError(
      "Saved verse data is invalid and was not changed."
    );
  }
  return value;
}

export function writeAnnotations(
  annotations: VerseAnnotation[],
  storage?: Storage
): void {
  const target = getStorage(storage);
  try {
    target.setItem(ANNOTATIONS_STORAGE_KEY, JSON.stringify(annotations));
  } catch {
    throw new AnnotationStorageError(
      "Saved verses could not be written. Check available device storage and try again."
    );
  }
}

export function updateAnnotation(
  annotations: VerseAnnotation[],
  draft: VerseAnnotationDraft,
  updatedAt = new Date().toISOString()
): VerseAnnotation[] {
  const id = annotationId(draft);
  const next = annotations.filter((item) => item.id !== id);
  if (!draft.bookmarked && !draft.highlighted && !draft.note.trim()) {
    return next;
  }

  return [
    ...next,
    {
      ...draft,
      id,
      updatedAt
    }
  ];
}

export function annotationId(
  verse: Pick<
    VerseAnnotationDraft,
    "translationId" | "bookId" | "chapterNumber" | "verseNumber"
  >
): string {
  return [
    verse.translationId,
    verse.bookId,
    verse.chapterNumber,
    verse.verseNumber
  ]
    .map(String)
    .map(encodeURIComponent)
    .join(":");
}

function getStorage(storage?: Storage): Storage {
  if (storage) return storage;
  try {
    return window.localStorage;
  } catch {
    throw new AnnotationStorageError(
      "This browser does not allow access to local saved-verse storage."
    );
  }
}

function isVerseAnnotation(value: unknown): value is VerseAnnotation {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    typeof item.translationId === "string" &&
    typeof item.translationName === "string" &&
    typeof item.bookId === "string" &&
    typeof item.bookName === "string" &&
    isPositiveInteger(item.chapterNumber) &&
    isPositiveInteger(item.verseNumber) &&
    typeof item.text === "string" &&
    typeof item.bookmarked === "boolean" &&
    typeof item.highlighted === "boolean" &&
    typeof item.note === "string" &&
    typeof item.updatedAt === "string"
  );
}

function isPositiveInteger(value: unknown): value is number {
  return Number.isInteger(value) && typeof value === "number" && value > 0;
}
