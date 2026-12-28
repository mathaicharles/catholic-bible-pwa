import { useEffect, useMemo, useState } from "react";
import {
  BibleDataUnavailableError,
  loadBibles
} from "./data/loadBible";
import {
  DailyReadingsUnavailableError,
  loadUSCCBDailyReadings,
  type USCCBDailyReadings
} from "./data/dailyReadings";
import { searchVerses } from "./data/search";
import type { BibleDataset } from "./data/types";
import {
  annotationId,
  readAnnotations,
  updateAnnotation,
  writeAnnotations,
  type VerseAnnotation,
  type VerseAnnotationDraft
} from "./data/annotations";
import { VerseTools } from "./VerseTools";
import { SavedVerses } from "./SavedVerses";
import "./app.css";

export function App() {
  const [datasets, setDatasets] = useState<BibleDataset[] | null>(null);
  const [selectedTranslationSource, setSelectedTranslationSource] = useState<
    string | null
  >(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dailyReadings, setDailyReadings] =
    useState<USCCBDailyReadings | null>(null);
  const [dailyReadingsError, setDailyReadingsError] = useState<string | null>(
    null
  );
  const [annotations, setAnnotations] = useState<VerseAnnotation[] | null>(
    null
  );
  const [annotationError, setAnnotationError] = useState<string | null>(null);
  const [readingDate, setReadingDate] = useState(todayLocalDate());
  const [testament, setTestament] = useState("");
  const [category, setCategory] = useState("");
  const [bookId, setBookId] = useState("");
  const [chapterNumber, setChapterNumber] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const dataset =
    datasets?.find(
      (item) => item.translation.sourceUrl === selectedTranslationSource
    ) ??
    datasets?.[0] ??
    null;

  useEffect(() => {
    let active = true;
    loadBibles()
      .then((loaded) => {
        if (active) setDatasets(loaded);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(
          error instanceof BibleDataUnavailableError
            ? error.message
            : error instanceof Error
              ? error.message
              : "Could not load Bible data."
        );
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      setAnnotations(readAnnotations());
    } catch (error) {
      setAnnotationError(
        error instanceof Error
          ? error.message
          : "Saved verses could not be loaded."
      );
    }
  }, []);

  useEffect(() => {
    let active = true;
    setDailyReadings(null);
    setDailyReadingsError(null);
    loadUSCCBDailyReadings(readingDate)
      .then((loaded) => {
        if (active) setDailyReadings(loaded);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setDailyReadingsError(
          error instanceof DailyReadingsUnavailableError
            ? error.message
            : error instanceof Error
              ? error.message
              : "Could not load daily readings."
        );
      });

    return () => {
      active = false;
    };
  }, [readingDate]);

  const testaments = useMemo(
    () => unique(dataset?.books.map((book) => book.testament) ?? []),
    [dataset]
  );
  const categories = useMemo(
    () =>
      unique(
        dataset?.books
          .filter((book) => !testament || book.testament === testament)
          .map((book) => book.category) ?? []
      ),
    [dataset, testament]
  );
  const books = useMemo(
    () =>
      dataset?.books.filter(
        (book) =>
          (!testament || book.testament === testament) &&
          (!category || book.category === category)
      ) ?? [],
    [dataset, testament, category]
  );
  const selectedBook = books.find((book) => book.id === bookId);
  const selectedChapter = selectedBook?.chapters.find(
    (chapter) => chapter.number === chapterNumber
  );
  const searchResponse = useMemo(
    () => (dataset && submittedQuery ? searchVerses(dataset, submittedQuery) : null),
    [dataset, submittedQuery]
  );
  const annotationMap = useMemo(
    () => new Map((annotations ?? []).map((item) => [item.id, item])),
    [annotations]
  );

  function getAnnotation(
    translationId: string,
    bookId: string,
    chapterNumber: number,
    verseNumber: number
  ): VerseAnnotation | undefined {
    return annotationMap.get(
      annotationId({ translationId, bookId, chapterNumber, verseNumber })
    );
  }

  function saveAnnotation(draft: VerseAnnotationDraft) {
    if (annotations === null) return;
    try {
      const next = updateAnnotation(annotations, draft);
      writeAnnotations(next);
      setAnnotations(next);
      setAnnotationError(null);
    } catch (error) {
      setAnnotationError(
        error instanceof Error
          ? error.message
          : "The verse annotation could not be saved."
      );
    }
  }

  function removeAnnotation(id: string) {
    if (annotations === null) return;
    try {
      const next = annotations.filter((item) => item.id !== id);
      writeAnnotations(next);
      setAnnotations(next);
      setAnnotationError(null);
    } catch (error) {
      setAnnotationError(
        error instanceof Error
          ? error.message
          : "The saved verse could not be removed."
      );
    }
  }

  function chooseTestament(value: string) {
    setTestament(value);
    setCategory("");
    setBookId("");
    setChapterNumber(null);
  }

  function chooseTranslation(sourceUrl: string) {
    setSelectedTranslationSource(sourceUrl);
    setTestament("");
    setCategory("");
    setBookId("");
    setChapterNumber(null);
    setSearchQuery("");
    setSubmittedQuery("");
  }

  function chooseCategory(value: string) {
    setCategory(value);
    setBookId("");
    setChapterNumber(null);
  }

  function chooseBook(value: string) {
    setBookId(value);
    setChapterNumber(null);
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div className="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 48 48" focusable="false">
            <path d="M24 3v20M17 10h14" />
            <path d="M6 22c6-3 12-2 18 1 6-3 12-4 18-1v17c-6-3-12-2-18 1-6-3-12-4-18-1zM24 23v17" />
          </svg>
        </div>
        <div>
          <h1>Catholic Bible</h1>
        </div>
      </header>

      <section className="reader-card daily-card" aria-labelledby="daily-title">
        <div className="section-heading">
          <p className="eyebrow">TODAY</p>
          <h2 id="daily-title">Mass Readings</h2>
        </div>
        <p className="daily-calendar">Calendar</p>
        <label className="date-picker">
          <span>Reading date</span>
          <input
            aria-label="Reading date"
            type="date"
            value={readingDate}
            onChange={(event) => setReadingDate(event.target.value)}
          />
        </label>

        {dailyReadings ? (
          <DailyReadingList day={dailyReadings} />
        ) : dailyReadingsError ? (
          <p className="daily-message" role="status">
            {dailyReadingsError}
          </p>
        ) : (
          <p className="daily-message" role="status">
            Loading the reading schedule…
          </p>
        )}
      </section>

      <section className="reader-card" aria-labelledby="reader-title">
        <div className="section-heading">
          <p className="eyebrow">READ</p>
          <h2 id="reader-title">Browse the Bible</h2>
        </div>

        {dataset ? (
          <>
            <div className="selector-grid">
              <label>
                <span>Translation</span>
                <select
                  aria-label="Translation"
                  value={dataset.translation.sourceUrl}
                  onChange={(event) => chooseTranslation(event.target.value)}
                >
                  {datasets?.map((item) => (
                    <option
                      key={item.translation.sourceUrl}
                      value={item.translation.sourceUrl}
                    >
                      {item.translation.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Testament</span>
                <select
                  aria-label="Testament"
                  value={testament}
                  onChange={(event) => chooseTestament(event.target.value)}
                >
                  <option value="">Choose testament</option>
                  {testaments.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Category</span>
                <select
                  aria-label="Category"
                  value={category}
                  onChange={(event) => chooseCategory(event.target.value)}
                  disabled={!testament}
                >
                  <option value="">Choose category</option>
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Book</span>
                <select
                  aria-label="Book"
                  value={bookId}
                  onChange={(event) => chooseBook(event.target.value)}
                  disabled={!category}
                >
                  <option value="">Choose book</option>
                  {books.map((book) => (
                    <option key={book.id} value={book.id}>
                      {book.name}
                    </option>
                  ))}
                </select>
              </label>
              {selectedBook && (
                <label>
                  <span>Chapter</span>
                  <select
                    aria-label="Chapter"
                    value={chapterNumber ?? ""}
                    onChange={(event) =>
                      setChapterNumber(
                        event.target.value ? Number(event.target.value) : null
                      )
                    }
                  >
                    <option value="">Choose chapter</option>
                    {selectedBook.chapters.map((chapter) => (
                      <option key={chapter.number} value={chapter.number}>
                        {chapter.number}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            {selectedBook && selectedChapter && (
              <article className="passage" aria-live="polite">
                <h3>
                  {selectedBook.name} · {selectedChapter.number}
                </h3>
                {selectedChapter.verses.map((verse) => (
                    <div
                      className={`verse-item ${
                        getAnnotation(
                          dataset.translation.sourceUrl,
                          selectedBook.id,
                          selectedChapter.number,
                          verse.number
                        )?.highlighted
                          ? "verse-item-highlighted"
                          : ""
                      }`}
                      key={verse.number}
                    >
                      <p className="verse">
                        <sup>{verse.number}</sup> {verse.text}
                      </p>
                      <VerseTools
                        translationId={dataset.translation.sourceUrl}
                        translationName={dataset.translation.name}
                        bookId={selectedBook.id}
                        bookName={selectedBook.name}
                        chapterNumber={selectedChapter.number}
                        verseNumber={verse.number}
                        text={verse.text}
                        annotation={getAnnotation(
                          dataset.translation.sourceUrl,
                          selectedBook.id,
                          selectedChapter.number,
                          verse.number
                        )}
                        disabled={annotations === null}
                        onChange={saveAnnotation}
                      />
                    </div>
                ))}
              </article>
            )}
            <p className="attribution">
              {dataset.translation.name} · {dataset.translation.attribution}
              {" "}
              <a
                href={dataset.translation.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Source
              </a>
            </p>
          </>
        ) : (
          <div className="empty-state" role="status">
            {loadError ? (
              <>
                <span className="empty-icon" aria-hidden="true">
                  !
                </span>
                <h3>Reader not ready yet</h3>
                <p>{loadError}</p>
              </>
            ) : (
              <p>Loading available Bible content…</p>
            )}
          </div>
        )}
      </section>

      <SavedVerses
        annotations={annotations}
        error={annotationError}
        onRemove={removeAnnotation}
      />

      <section className="reader-card search-card" aria-labelledby="search-title">
        <div className="section-heading">
          <p className="eyebrow">FIND</p>
          <h2 id="search-title">Search Scripture</h2>
        </div>
        <form
          className="search-form"
          onSubmit={(event) => {
            event.preventDefault();
            setSubmittedQuery(searchQuery.trim());
          }}
        >
          <label htmlFor="scripture-search">Reference or words</label>
          <div className="search-controls">
            <input
              id="scripture-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Book name and chapter, or words"
              disabled={!dataset}
            />
            <button type="submit" disabled={!dataset || !searchQuery.trim()}>
              Search
            </button>
          </div>
        </form>

        {dataset && submittedQuery && searchResponse && (
          <div className="search-results" aria-live="polite">
            {searchResponse.totalMatches === 0 ? (
              <p role="status">No matches found.</p>
            ) : (
              <>
                <p role="status">
                  {searchResponse.totalMatches}{" "}
                  {searchResponse.totalMatches === 1 ? "match" : "matches"}
                  {searchResponse.truncated ? " (showing the first 100)" : ""}
                </p>
                <ol>
                  {searchResponse.results.map((result) => (
                    <li
                      key={`${result.bookId}-${result.chapterNumber}-${result.verseNumber}`}
                    >
                      <p className="search-reference">
                        {result.bookName} {result.chapterNumber}:
                        {result.verseNumber}
                      </p>
                      <p>{result.text}</p>
                      <VerseTools
                        translationId={dataset.translation.sourceUrl}
                        translationName={dataset.translation.name}
                        bookId={result.bookId}
                        bookName={result.bookName}
                        chapterNumber={result.chapterNumber}
                        verseNumber={result.verseNumber}
                        text={result.text}
                        annotation={getAnnotation(
                          dataset.translation.sourceUrl,
                          result.bookId,
                          result.chapterNumber,
                          result.verseNumber
                        )}
                        disabled={annotations === null}
                        onChange={saveAnnotation}
                      />
                    </li>
                  ))}
                </ol>
              </>
            )}
          </div>
        )}

        {!dataset && loadError && (
          <p className="search-unavailable" role="status">
            Search is unavailable until a verified Bible dataset is installed.
          </p>
        )}
      </section>

      <footer>
        <p>Your saved notes and verses stay on this device.</p>
      </footer>
    </main>
  );
}

function DailyReadingList({
  day
}: {
  day: USCCBDailyReadings;
}) {
  const readings: Array<[string, string | null | undefined]> = [
    ["First Reading", day.readings.firstReading],
    ["Psalm", day.readings.psalm],
    ["Second Reading", day.readings.secondReading],
    ["Gospel", day.readings.gospel]
  ];

  return (
    <>
      {day.season && <p className="celebration">{day.season}</p>}
      <div className="daily-readings">
        {readings.map(([label, reference]) => {
          if (!reference) return null;
          return (
            <article className="daily-reading" key={label}>
              <h3>{label}</h3>
              <p className="daily-reference">{reference}</p>
            </article>
          );
        })}
      </div>
      <p className="attribution">
        Reference feed:{" "}
        <a
          href="https://github.com/cpbjr/catholic-readings-api/blob/main/LICENSE"
          target="_blank"
          rel="noreferrer"
        >
          Catholic Readings API (MIT license)
        </a>
        , based on USCCB readings. The feed provides references, not Bible text.
      </p>
      <a
        className="daily-source-link"
        href={day.usccbLink}
        target="_blank"
        rel="noreferrer"
      >
        Open full readings on USCCB
      </a>
    </>
  );
}

function unique(items: string[]): string[] {
  return [...new Set(items)];
}

function todayLocalDate(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
