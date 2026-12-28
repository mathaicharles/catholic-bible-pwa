import type { BibleDataset, BibleBook } from "./types";

export interface VerseSearchResult {
  bookId: string;
  bookName: string;
  chapterNumber: number;
  verseNumber: number;
  text: string;
}

export interface VerseSearchResponse {
  results: VerseSearchResult[];
  totalMatches: number;
  truncated: boolean;
}

const MAX_RESULTS = 100;

export function searchVerses(
  dataset: BibleDataset,
  query: string
): VerseSearchResponse {
  const cleanedQuery = query.trim();
  if (!cleanedQuery) {
    return { results: [], totalMatches: 0, truncated: false };
  }

  const reference = parseReference(cleanedQuery, dataset.books);
  const matches: VerseSearchResult[] = [];

  for (const book of dataset.books) {
    if (reference && book.id !== reference.book.id) continue;

    for (const chapter of book.chapters) {
      if (reference && chapter.number !== reference.chapterNumber) continue;

      for (const verse of chapter.verses) {
        if (
          reference &&
          (verse.number < reference.firstVerse ||
            verse.number > reference.lastVerse)
        ) {
          continue;
        }

        if (!reference && !matchesWords(verse.text, cleanedQuery)) continue;

        matches.push({
          bookId: book.id,
          bookName: book.name,
          chapterNumber: chapter.number,
          verseNumber: verse.number,
          text: verse.text
        });
      }
    }
  }

  return {
    results: matches.slice(0, MAX_RESULTS),
    totalMatches: matches.length,
    truncated: matches.length > MAX_RESULTS
  };
}

function parseReference(
  query: string,
  books: BibleBook[]
):
  | {
      book: BibleBook;
      chapterNumber: number;
      firstVerse: number;
      lastVerse: number;
    }
  | undefined {
  const sortedBooks = [...books].sort(
    (left, right) => right.name.length - left.name.length
  );

  for (const book of sortedBooks) {
    const escapedName = book.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = query.match(
      new RegExp(
        `^${escapedName}\\s+(\\d+)(?:\\s*:\\s*(\\d+)(?:\\s*[-–]\\s*(\\d+))?)?$`,
        "i"
      )
    );
    if (!match) continue;

    const chapterNumber = Number(match[1]);
    const chapter = book.chapters.find(
      (item) => item.number === chapterNumber
    );
    if (!chapter) return undefined;

    const firstVerse = match[2] ? Number(match[2]) : 1;
    const lastVerse = match[3] ? Number(match[3]) : match[2] ? firstVerse : Infinity;
    if (firstVerse > lastVerse) return undefined;

    const lastAvailableVerse =
      chapter.verses[chapter.verses.length - 1]?.number ?? 0;
    if (firstVerse > lastAvailableVerse) return undefined;

    return { book, chapterNumber, firstVerse, lastVerse };
  }

  return undefined;
}

function matchesWords(text: string, query: string): boolean {
  const normalizedText = new Set(tokenize(text));
  const terms = tokenize(query);

  return terms.length > 0 && terms.every((term) => normalizedText.has(term));
}

function tokenize(value: string): string[] {
  return normalizeSearchText(value)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase();
}
