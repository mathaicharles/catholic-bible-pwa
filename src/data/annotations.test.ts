import { beforeEach, describe, expect, it } from "vitest";
import {
  ANNOTATIONS_STORAGE_KEY,
  AnnotationStorageError,
  readAnnotations,
  updateAnnotation,
  writeAnnotations,
  type VerseAnnotationDraft
} from "./annotations";

const draft: VerseAnnotationDraft = {
  translationId: "https://example.test/translation",
  translationName: "Fixture translation",
  bookId: "fixture-book",
  bookName: "Fixture Book",
  chapterNumber: 7,
  verseNumber: 11,
  text: "Fixture text, not Scripture.",
  bookmarked: true,
  highlighted: true,
  note: "A private fixture note."
};

describe("verse annotations", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("persists bookmarks, highlights, and notes locally", () => {
    const updated = updateAnnotation([], draft, "2030-05-06T12:00:00.000Z");
    writeAnnotations(updated);

    expect(readAnnotations()).toEqual(updated);
    expect(localStorage.getItem(ANNOTATIONS_STORAGE_KEY)).toContain(
      "A private fixture note."
    );
  });

  it("removes a record when all annotation types are cleared", () => {
    const saved = updateAnnotation([], draft, "2030-05-06T12:00:00.000Z");
    const cleared = updateAnnotation(
      saved,
      { ...draft, bookmarked: false, highlighted: false, note: "" },
      "2030-05-06T12:01:00.000Z"
    );

    expect(cleared).toEqual([]);
  });

  it("surfaces damaged storage without overwriting it", () => {
    localStorage.setItem(ANNOTATIONS_STORAGE_KEY, "{not valid json");

    expect(() => readAnnotations()).toThrow(AnnotationStorageError);
    expect(localStorage.getItem(ANNOTATIONS_STORAGE_KEY)).toBe(
      "{not valid json"
    );
  });
});
