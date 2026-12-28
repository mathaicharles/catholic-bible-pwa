import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const dataset = JSON.parse(
  readFileSync("public/data/bible.json", "utf8")
);

describe("bundled Douay-Rheims data", () => {
  it("includes the full source canon and source/license metadata", () => {
    expect(dataset.books).toHaveLength(73);
    expect(new Set(dataset.books.map((book) => book.id)).size).toBe(73);
    expect(dataset.translation).toMatchObject({
      name: "Douay-Rheims 1899",
      sourceUrl: "https://ebible.org/details.php?id=engDRA",
      license: "Public Domain (as stated by eBible.org)"
    });
  });

  it("contains the source-listed deuterocanonical books and populated passages", () => {
    const bookIds = new Set(dataset.books.map((book) => book.id));
    for (const id of ["TOB", "JDT", "WIS", "SIR", "BAR", "1MA", "2MA"]) {
      expect(bookIds.has(id)).toBe(true);
    }

    for (const book of dataset.books) {
      expect(book.chapters.length).toBeGreaterThan(0);
      for (const chapter of book.chapters) {
        expect(chapter.verses.length).toBeGreaterThan(0);
        for (const verse of chapter.verses) {
          expect(verse.text.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });
});
