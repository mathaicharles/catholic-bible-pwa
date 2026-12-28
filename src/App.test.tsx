import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import {
  BibleDataUnavailableError,
  loadBibles
} from "./data/loadBible";
import {
  DailyReadingsUnavailableError,
  loadUSCCBDailyReadings
} from "./data/dailyReadings";
import type { USCCBDailyReadings } from "./data/dailyReadings";
import { ANNOTATIONS_STORAGE_KEY } from "./data/annotations";
import type { BibleDataset } from "./data/types";

const readerFixture: BibleDataset = {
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

const ervReaderFixture: BibleDataset = {
  ...readerFixture,
  translation: {
    ...readerFixture.translation,
    name: "English Revised Version (ERV)",
    sourceUrl: "https://openbible.com/pdfs/erv.pdf"
  },
  books: readerFixture.books.map((book) => ({
    ...book,
    chapters: book.chapters.map((chapter) => ({
      ...chapter,
      verses: chapter.verses.map((verse) => ({
        ...verse,
        text: "ERV fixture text."
      }))
    }))
  }))
};

const usccbReadingsFixture: USCCBDailyReadings = {
  date: "2030-05-06",
  season: "Fixture season",
  readings: {
    firstReading: "Fixture Book 7:11-12",
    psalm: "Fixture Book 7:13",
    gospel: "Fixture Book 8:2"
  },
  usccbLink: "https://bible.usccb.org/bible/readings/050630.cfm"
};

vi.mock("./data/loadBible", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./data/loadBible")>();
  return {
    ...actual,
    loadBibles: vi
      .fn()
      .mockRejectedValue(new actual.BibleDataUnavailableError())
  };
});

vi.mock("./data/dailyReadings", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./data/dailyReadings")>();
  return {
    ...actual,
    loadUSCCBDailyReadings: vi
      .fn()
      .mockRejectedValue(new actual.DailyReadingsUnavailableError())
  };
});

describe("reader shell", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(loadBibles).mockRejectedValue(new BibleDataUnavailableError());
    vi.mocked(loadUSCCBDailyReadings).mockRejectedValue(
      new DailyReadingsUnavailableError()
    );
  });

  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(navigator, "share");
  });

  it("explains that Scripture is unavailable until source and rights are verified", async () => {
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Reader not ready yet" })
    ).toBeInTheDocument();
    expect(screen.getByText(/No verified Bible dataset is installed/)).toHaveTextContent(
      "No verified Bible dataset is installed"
    );
  });

  it("navigates through testament, category, book and chapter to verses", async () => {
    vi.mocked(loadBibles).mockResolvedValue([readerFixture, ervReaderFixture]);
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      await screen.findByRole("combobox", { name: "Testament" }),
      "Fixture Testament"
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Category" }),
      "Fixture Category"
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Book" }),
      "fixture-book"
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Chapter" }),
      "7"
    );

    const passage = screen.getByRole("article");
    expect(within(passage).getByText(/Fixture Book/)).toBeInTheDocument();
    expect(
      within(passage).getByText(/Fixture text, not Scripture/)
    ).toBeInTheDocument();
  });

  it("searches fixture text and presents the dataset-derived reference", async () => {
    vi.mocked(loadBibles).mockResolvedValue([readerFixture, ervReaderFixture]);
    const user = userEvent.setup();
    render(<App />);

    const input = await screen.findByRole("searchbox", {
      name: "Reference or words"
    });
    await user.type(input, "Fixture text");
    await user.click(screen.getByRole("button", { name: "Search" }));

    expect(await screen.findByText("Fixture Book 7:11")).toBeInTheDocument();
    expect(
      screen.getByText("Fixture text, not Scripture.")
    ).toBeInTheDocument();
  });

  it("explains that readings need a verified calendar", async () => {
    render(<App />);

    expect(
      await screen.findByText(/No verified daily-reading calendar is installed/)
    ).toBeInTheDocument();
  });

  it("shows USCCB reference data and links to the official full readings", async () => {
    vi.mocked(loadUSCCBDailyReadings).mockResolvedValue(usccbReadingsFixture);
    render(<App />);

    fireEvent.change(screen.getByLabelText("Reading date"), {
      target: { value: "2030-05-06" }
    });

    expect(
      await screen.findByText("Fixture season")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "First Reading" })
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Second Reading" })).toBeNull();
    expect(screen.getByText("Fixture Book 7:11-12")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Open full readings on USCCB" })
    ).toHaveAttribute("href", usccbReadingsFixture.usccbLink);
    expect(
      screen.getByRole("link", { name: "Catholic Readings API (MIT license)" })
    ).toHaveAttribute(
      "href",
      "https://github.com/cpbjr/catholic-readings-api/blob/main/LICENSE"
    );
  });

  it("saves a bookmark, highlight, and private note on this device", async () => {
    vi.mocked(loadBibles).mockResolvedValue([readerFixture, ervReaderFixture]);
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      await screen.findByRole("combobox", { name: "Testament" }),
      "Fixture Testament"
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Category" }),
      "Fixture Category"
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Book" }),
      "fixture-book"
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Chapter" }),
      "7"
    );

    const bookmarkButton = await screen.findByRole("button", {
      name: "Bookmark Fixture Book 7:11"
    });
    await waitFor(() => expect(bookmarkButton).toBeEnabled());
    await user.click(bookmarkButton);
    await user.click(
      screen.getByRole("button", { name: "Highlight Fixture Book 7:11" })
    );
    await user.click(
      screen.getByRole("button", { name: "Add note to Fixture Book 7:11" })
    );
    await user.type(
      screen.getByRole("textbox", { name: "Note for Fixture Book 7:11" }),
      "My fixture note"
    );
    await user.click(screen.getByRole("button", { name: "Save note" }));

    const stored = JSON.parse(
      localStorage.getItem(ANNOTATIONS_STORAGE_KEY) ?? "[]"
    );
    expect(stored[0]).toMatchObject({
      bookmarked: true,
      highlighted: true,
      note: "My fixture note"
    });
    expect(
      screen.getByText("My fixture note", { selector: ".saved-note-text" })
    ).toBeInTheDocument();
  });

  it("shares the selected verse through the native share API when available", async () => {
    vi.mocked(loadBibles).mockResolvedValue([readerFixture, ervReaderFixture]);
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: share
    });
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      await screen.findByRole("combobox", { name: "Testament" }),
      "Fixture Testament"
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Category" }),
      "Fixture Category"
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Book" }),
      "fixture-book"
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Chapter" }),
      "7"
    );
    const shareButton = await screen.findByRole("button", {
      name: "Share Fixture Book 7:11"
    });
    await waitFor(() => expect(shareButton).toBeEnabled());
    await user.click(shareButton);

    await waitFor(() =>
      expect(share).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Fixture Book 7:11",
          text: expect.stringContaining("Fixture text, not Scripture.")
        })
      )
    );
  });

  it("switches the reader to the selected translation", async () => {
    vi.mocked(loadBibles).mockResolvedValue([readerFixture, ervReaderFixture]);
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(
      await screen.findByRole("combobox", { name: "Translation" }),
      ervReaderFixture.translation.sourceUrl
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Testament" }),
      "Fixture Testament"
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Category" }),
      "Fixture Category"
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Book" }),
      "fixture-book"
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Chapter" }),
      "7"
    );

    expect(await screen.findByText("ERV fixture text.")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Source" })
    ).toHaveAttribute("href", ervReaderFixture.translation.sourceUrl);
  });
});
