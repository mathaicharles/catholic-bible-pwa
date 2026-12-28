import { describe, expect, it } from "vitest";
import type { BibleDataset } from "./types";
import { searchVerses } from "./search";

const fixture: BibleDataset = {
  schemaVersion: 1,
  translation: {
    name: "Fixture translation",
    sourceUrl: "https://example.test/source",
    license: "Fixture license",
    attribution: "Fixture attribution"
  },
  books: [
    {
      id: "fixture-book",
      name: "Fixture Book",
      testament: "Fixture Testament",
      category: "Fixture Category",
      chapters: [
        {
          number: 7,
          verses: [
            { number: 11, text: "Café sample phrase." },
            { number: 12, text: "Another sample text." },
            { number: 13, text: "Unrelated words." }
          ]
        }
      ]
    }
  ]
};

describe("searchVerses", () => {
  it("finds a dataset-provided chapter and verse reference", () => {
    const response = searchVerses(fixture, "Fixture Book 7:12");

    expect(response.results).toHaveLength(1);
    expect(response.results[0]).toMatchObject({
      bookName: "Fixture Book",
      chapterNumber: 7,
      verseNumber: 12
    });
  });

  it("finds every verse in a requested range", () => {
    const response = searchVerses(fixture, "Fixture Book 7:11-12");

    expect(response.results.map((result) => result.verseNumber)).toEqual([
      11, 12
    ]);
  });

  it("matches all words without diacritic sensitivity", () => {
    const response = searchVerses(fixture, "CAFE phrase");

    expect(response.results.map((result) => result.verseNumber)).toEqual([11]);
  });

  it("matches whole words rather than substrings", () => {
    expect(searchVerses(fixture, "the").totalMatches).toBe(0);
  });

  it("returns no matches for a verse outside the dataset", () => {
    expect(searchVerses(fixture, "Fixture Book 7:99").totalMatches).toBe(0);
  });

  it("limits rendered results while reporting the full match count", () => {
    const manyVerses = {
      ...fixture,
      books: [
        {
          ...fixture.books[0],
          chapters: [
            {
              number: 7,
              verses: Array.from({ length: 105 }, (_, index) => ({
                number: index + 1,
                text: "Common fixture search term."
              }))
            }
          ]
        }
      ]
    } satisfies BibleDataset;

    const response = searchVerses(manyVerses, "fixture");

    expect(response.results).toHaveLength(100);
    expect(response.totalMatches).toBe(105);
    expect(response.truncated).toBe(true);
  });
});
