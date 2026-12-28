export interface Verse {
  number: number;
  text: string;
}

export interface Chapter {
  number: number;
  verses: Verse[];
}

export interface BibleBook {
  id: string;
  name: string;
  testament: string;
  category: string;
  chapters: Chapter[];
}

export interface BibleDataset {
  schemaVersion: 1;
  translation: {
    name: string;
    sourceUrl: string;
    license: string;
    attribution: string;
  };
  books: BibleBook[];
}

export function isBibleDataset(value: unknown): value is BibleDataset {
  if (!isRecord(value) || value.schemaVersion !== 1) return false;
  if (!isRecord(value.translation) || !Array.isArray(value.books)) return false;

  const translation = value.translation;
  if (
    !isNonEmptyString(translation.name) ||
    !isNonEmptyString(translation.sourceUrl) ||
    !isNonEmptyString(translation.license) ||
    !isNonEmptyString(translation.attribution)
  ) {
    return false;
  }

  return value.books.every(isBook);
}

function isBook(value: unknown): value is BibleBook {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    isNonEmptyString(value.testament) &&
    isNonEmptyString(value.category) &&
    Array.isArray(value.chapters) &&
    value.chapters.every(isChapter)
  );
}

function isChapter(value: unknown): value is Chapter {
  if (!isRecord(value)) return false;
  return (
    isPositiveInteger(value.number) &&
    Array.isArray(value.verses) &&
    value.verses.every(isVerse)
  );
}

function isVerse(value: unknown): value is Verse {
  if (!isRecord(value)) return false;
  return isPositiveInteger(value.number) && typeof value.text === "string";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isPositiveInteger(value: unknown): value is number {
  return Number.isInteger(value) && typeof value === "number" && value > 0;
}
