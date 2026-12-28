import { describe, expect, it, vi } from "vitest";
import {
  DailyReadingsUnavailableError,
  getReadingsForDate,
  isDailyReadingsDataset,
  loadDailyReadings,
  loadUSCCBDailyReadings,
  resolveReading,
  type DailyReadingsDataset,
  type USCCBDailyReadings,
  type ScriptureRange
} from "./dailyReadings";
import type { BibleDataset } from "./types";

const scheduleFixture: DailyReadingsDataset = {
  schemaVersion: 1,
  calendar: {
    name: "Fixture calendar",
    sourceUrl: "https://example.test/calendar",
    license: "Fixture license",
    attribution: "Fixture attribution"
  },
  days: [
    {
      date: "2030-05-06",
      firstReading: {
        bookId: "fixture-book",
        startChapter: 7,
        startVerse: 11,
        endChapter: 7,
        endVerse: 12
      },
      psalm: {
        bookId: "fixture-book",
        startChapter: 7,
        startVerse: 13,
        endChapter: 7,
        endVerse: 13
      },
      gospel: {
        bookId: "fixture-book",
        startChapter: 8,
        startVerse: 2,
        endChapter: 8,
        endVerse: 2
      }
    }
  ]
};

const usccbFixture: USCCBDailyReadings = {
  date: "2030-05-06",
  season: "Fixture season",
  readings: {
    firstReading: "Fixture Book 7:11-12",
    psalm: "Fixture Book 7:13",
    gospel: "Fixture Book 8:2"
  },
  usccbLink: "https://bible.usccb.org/bible/readings/050630.cfm"
};

const bibleFixture: BibleDataset = {
  schemaVersion: 1,
  translation: {
    name: "Fixture translation",
    sourceUrl: "https://example.test/translation",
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
            { number: 11, text: "First fixture line." },
            { number: 12, text: "Second fixture line." },
            { number: 13, text: "Psalm fixture line." }
          ]
        },
        {
          number: 8,
          verses: [{ number: 2, text: "Gospel fixture line." }]
        }
      ]
    }
  ]
};

describe("daily readings", () => {
  it("requires official-source metadata and valid calendar dates", () => {
    expect(isDailyReadingsDataset(scheduleFixture)).toBe(true);
    expect(
      isDailyReadingsDataset({
        ...scheduleFixture,
        days: [{ ...scheduleFixture.days[0], date: "2030-02-31" }]
      })
    ).toBe(false);
  });

  it("rejects duplicate dates", () => {
    expect(
      isDailyReadingsDataset({
        ...scheduleFixture,
        days: [...scheduleFixture.days, scheduleFixture.days[0]]
      })
    ).toBe(false);
  });

  it("reports a missing schedule without parsing the app HTML fallback as JSON", async () => {
    await expect(
      loadDailyReadings(
        vi.fn().mockResolvedValue(
          new Response("<!doctype html>", {
            status: 200,
            headers: { "content-type": "text/html" }
          })
        )
      )
    ).rejects.toMatchObject({
      name: DailyReadingsUnavailableError.name,
      message:
        "No verified daily-reading calendar is installed. Readings and references will not be guessed."
    });
  });

  it("loads the requested date from the USCCB reference feed", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(usccbFixture), {
        status: 200,
        headers: { "content-type": "application/json" }
      })
    );

    await expect(
      loadUSCCBDailyReadings("2030-05-06", fetcher)
    ).resolves.toEqual(usccbFixture);
    expect(fetcher).toHaveBeenCalledWith(
      "https://cpbjr.github.io/catholic-readings-api/readings/2030/05-06.json"
    );
  });

  it("rejects USCCB feed records with an untrusted full-reading link", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          ...usccbFixture,
          usccbLink: "https://example.test/reading"
        }),
        {
          status: 200,
          headers: { "content-type": "application/json" }
        }
      )
    );

    await expect(
      loadUSCCBDailyReadings("2030-05-06", fetcher)
    ).rejects.toMatchObject({ name: "InvalidDailyReadingsError" });
  });

  it("rejects an invalid date before requesting the feed", async () => {
    const fetcher = vi.fn();

    await expect(
      loadUSCCBDailyReadings("2030-02-31", fetcher)
    ).rejects.toThrow("Reading date must be a valid YYYY-MM-DD date.");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("selects only the entry for the requested date", () => {
    expect(getReadingsForDate(scheduleFixture, "2030-05-06")).toBe(
      scheduleFixture.days[0]
    );
    expect(getReadingsForDate(scheduleFixture, "2030-05-07")).toBeUndefined();
  });

  it("resolves and formats a supplied verse range from the selected Bible dataset", () => {
    const range: ScriptureRange =
      scheduleFixture.days[0].firstReading;
    const passage = resolveReading(bibleFixture, range);

    expect(passage?.reference).toBe("Fixture Book 7:11–12");
    expect(passage?.verses.map((verse) => verse.text)).toEqual([
      "First fixture line.",
      "Second fixture line."
    ]);
  });

  it("resolves a supplied range that crosses chapter boundaries", () => {
    const passage = resolveReading(bibleFixture, {
      bookId: "fixture-book",
      startChapter: 7,
      startVerse: 13,
      endChapter: 8,
      endVerse: 2
    });

    expect(passage?.reference).toBe("Fixture Book 7:13–8:2");
    expect(
      passage?.verses.map((verse) => [verse.chapterNumber, verse.number])
    ).toEqual([
      [7, 13],
      [8, 2]
    ]);
  });

  it("rejects a schedule range that does not resolve in the Bible dataset", () => {
    expect(
      resolveReading(bibleFixture, {
        ...scheduleFixture.days[0].firstReading,
        startVerse: 90
      })
    ).toBeUndefined();
  });
});
