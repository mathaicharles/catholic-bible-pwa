import type { BibleDataset } from "./types";

export interface ScriptureRange {
  bookId: string;
  startChapter: number;
  startVerse: number;
  endChapter: number;
  endVerse: number;
}

export interface DailyReadingEntry {
  date: string;
  celebration?: string;
  firstReading: ScriptureRange;
  psalm: ScriptureRange;
  secondReading?: ScriptureRange;
  gospel: ScriptureRange;
}

export interface DailyReadingsDataset {
  schemaVersion: 1;
  calendar: {
    name: string;
    sourceUrl: string;
    license: string;
    attribution: string;
  };
  days: DailyReadingEntry[];
}

export interface USCCBDailyReadings {
  date: string;
  season?: string;
  readings: {
    firstReading: string;
    psalm: string;
    secondReading?: string | null;
    gospel: string;
  };
  usccbLink: string;
}

export interface ResolvedReading {
  bookName: string;
  reference: string;
  verses: Array<{ chapterNumber: number; number: number; text: string }>;
}

export class DailyReadingsUnavailableError extends Error {
  constructor(
    message = "No verified daily-reading calendar is installed. Readings and references will not be guessed."
  ) {
    super(
      message
    );
    this.name = "DailyReadingsUnavailableError";
  }
}

export class InvalidDailyReadingsError extends Error {
  constructor() {
    super("The daily-reading schedule is invalid or missing attribution.");
    this.name = "InvalidDailyReadingsError";
  }
}

export async function loadDailyReadings(
  fetcher: typeof fetch = fetch
): Promise<DailyReadingsDataset> {
  const response = await fetcher("/data/daily-readings.json");
  if (response.status === 404) throw new DailyReadingsUnavailableError();
  if (!response.ok) {
    throw new Error(
      `Could not load daily-reading schedule (HTTP ${response.status}).`
    );
  }
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new DailyReadingsUnavailableError();
  }

  const value: unknown = await response.json();
  if (!isDailyReadingsDataset(value)) throw new InvalidDailyReadingsError();
  return value;
}

export async function loadUSCCBDailyReadings(
  date: string,
  fetcher: typeof fetch = fetch
): Promise<USCCBDailyReadings> {
  if (!isValidDate(date)) {
    throw new RangeError("Reading date must be a valid YYYY-MM-DD date.");
  }

  const [year, month, day] = date.split("-");
  const url = `https://cpbjr.github.io/catholic-readings-api/readings/${year}/${month}-${day}.json`;
  const response = await fetcher(url);
  if (response.status === 404) {
    throw new DailyReadingsUnavailableError(
      `No U.S. readings are available for ${date} from the configured source.`
    );
  }
  if (!response.ok) {
    throw new Error(
      `Could not load U.S. readings (HTTP ${response.status}).`
    );
  }
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new InvalidDailyReadingsError();
  }

  const value: unknown = await response.json();
  if (!isUSCCBDailyReadings(value, date)) {
    throw new InvalidDailyReadingsError();
  }
  return value;
}

export function isDailyReadingsDataset(
  value: unknown
): value is DailyReadingsDataset {
  if (!isRecord(value) || value.schemaVersion !== 1) return false;
  if (!isRecord(value.calendar) || !Array.isArray(value.days)) return false;

  const calendar = value.calendar;
  if (
    !isNonEmptyString(calendar.name) ||
    !isNonEmptyString(calendar.sourceUrl) ||
    !isNonEmptyString(calendar.license) ||
    !isNonEmptyString(calendar.attribution)
  ) {
    return false;
  }

  const dates = new Set<string>();
  for (const day of value.days) {
    if (!isDailyReadingEntry(day) || dates.has(day.date)) return false;
    dates.add(day.date);
  }
  return true;
}

function isUSCCBDailyReadings(
  value: unknown,
  expectedDate: string
): value is USCCBDailyReadings {
  if (!isRecord(value) || value.date !== expectedDate) return false;
  if (
    value.season !== undefined &&
    typeof value.season !== "string"
  ) {
    return false;
  }
  if (!isRecord(value.readings)) return false;

  const readings = value.readings;
  return (
    isNonEmptyString(readings.firstReading) &&
    isNonEmptyString(readings.psalm) &&
    (readings.secondReading === undefined ||
      readings.secondReading === null ||
      isNonEmptyString(readings.secondReading)) &&
    isNonEmptyString(readings.gospel) &&
    isUSCCBReadingLink(value.usccbLink)
  );
}

function isUSCCBReadingLink(value: unknown): value is string {
  if (!isNonEmptyString(value)) return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "bible.usccb.org" &&
      url.pathname.startsWith("/bible/readings/")
    );
  } catch {
    return false;
  }
}

export function getReadingsForDate(
  dataset: DailyReadingsDataset,
  date: string
): DailyReadingEntry | undefined {
  return dataset.days.find((day) => day.date === date);
}

export function resolveReading(
  bible: BibleDataset,
  range: ScriptureRange
): ResolvedReading | undefined {
  const book = bible.books.find((item) => item.id === range.bookId);
  if (!book) return undefined;

  const flattened = book.chapters.flatMap((chapter) =>
    chapter.verses.map((verse) => ({
      chapterNumber: chapter.number,
      verse
    }))
  );
  const start = flattened.findIndex(
    (item) =>
      item.chapterNumber === range.startChapter &&
      item.verse.number === range.startVerse
  );
  const end = flattened.findIndex(
    (item) =>
      item.chapterNumber === range.endChapter &&
      item.verse.number === range.endVerse
  );
  if (start < 0 || end < start) return undefined;

  const startChapter = book.chapters.find(
    (chapter) => chapter.number === range.startChapter
  );
  const endChapter = book.chapters.find(
    (chapter) => chapter.number === range.endChapter
  );
  if (!startChapter || !endChapter) return undefined;

  const reference =
    range.startChapter === range.endChapter
      ? `${book.name} ${range.startChapter}:${range.startVerse}${
          range.startVerse === range.endVerse
            ? ""
            : `–${range.endVerse}`
        }`
      : `${book.name} ${range.startChapter}:${range.startVerse}–${range.endChapter}:${range.endVerse}`;

  return {
    bookName: book.name,
    reference,
    verses: flattened
      .slice(start, end + 1)
      .map((item) => ({ chapterNumber: item.chapterNumber, ...item.verse }))
  };
}

function isDailyReadingEntry(value: unknown): value is DailyReadingEntry {
  if (!isRecord(value) || !isValidDate(value.date)) return false;
  return (
    (value.celebration === undefined ||
      typeof value.celebration === "string") &&
    isScriptureRange(value.firstReading) &&
    isScriptureRange(value.psalm) &&
    (value.secondReading === undefined ||
      isScriptureRange(value.secondReading)) &&
    isScriptureRange(value.gospel)
  );
}

function isScriptureRange(value: unknown): value is ScriptureRange {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.bookId) &&
    isPositiveInteger(value.startChapter) &&
    isPositiveInteger(value.startVerse) &&
    isPositiveInteger(value.endChapter) &&
    isPositiveInteger(value.endVerse)
  );
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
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
