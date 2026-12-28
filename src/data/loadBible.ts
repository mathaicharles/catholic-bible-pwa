import { isBibleDataset, type BibleDataset } from "./types";

export class BibleDataUnavailableError extends Error {
  constructor() {
    super(
      "No verified Bible dataset is installed. Scripture will be added only after its source and reuse rights are confirmed."
    );
    this.name = "BibleDataUnavailableError";
  }
}

export class InvalidBibleDataError extends Error {
  constructor() {
    super("The installed Bible dataset is invalid or missing attribution.");
    this.name = "InvalidBibleDataError";
  }
}

export async function loadBible(
  fetcher: typeof fetch = fetch,
  dataUrl = "/data/bible.json"
): Promise<BibleDataset> {
  const response = await fetcher(dataUrl);
  if (response.status === 404) throw new BibleDataUnavailableError();
  if (!response.ok) {
    throw new Error(`Could not load Bible data (HTTP ${response.status}).`);
  }
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new BibleDataUnavailableError();
  }

  const value: unknown = await response.json();
  if (!isBibleDataset(value)) throw new InvalidBibleDataError();
  return value;
}

export async function loadBibles(
  fetcher: typeof fetch = fetch
): Promise<BibleDataset[]> {
  return Promise.all([
    loadBible(fetcher),
    loadBible(fetcher, "/data/bible-erv.json")
  ]);
}
