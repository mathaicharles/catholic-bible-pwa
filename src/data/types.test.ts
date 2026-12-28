import { describe, expect, it } from "vitest";
import { isBibleDataset } from "./types";

const validFixture = {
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
          verses: [{ number: 11, text: "Fixture text, not Scripture." }]
        }
      ]
    }
  ]
};

describe("isBibleDataset", () => {
  it("accepts a dataset with source and license attribution", () => {
    expect(isBibleDataset(validFixture)).toBe(true);
  });

  it("rejects a dataset without license attribution", () => {
    const invalidFixture = {
      ...validFixture,
      translation: { ...validFixture.translation, license: " " }
    };

    expect(isBibleDataset(invalidFixture)).toBe(false);
  });

  it("rejects malformed verse data", () => {
    const invalidFixture = {
      ...validFixture,
      books: [
        {
          ...validFixture.books[0],
          chapters: [
            {
              number: 7,
              verses: [{ number: 0, text: "Fixture text." }]
            }
          ]
        }
      ]
    };

    expect(isBibleDataset(invalidFixture)).toBe(false);
  });
});
