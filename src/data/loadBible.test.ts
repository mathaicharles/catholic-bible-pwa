import { describe, expect, it, vi } from "vitest";
import {
  BibleDataUnavailableError,
  InvalidBibleDataError,
  loadBible,
  loadBibles
} from "./loadBible";

describe("loadBible", () => {
  it("reports missing Scripture data as a licensing/source gate", async () => {
    await expect(
      loadBible(vi.fn().mockResolvedValue(new Response(null, { status: 404 })))
    ).rejects.toBeInstanceOf(BibleDataUnavailableError);
  });

  it("treats the dev-server HTML fallback as a missing dataset", async () => {
    await expect(
      loadBible(
        vi.fn().mockResolvedValue(
          new Response("<!doctype html>", {
            status: 200,
            headers: { "content-type": "text/html" }
          })
        )
      )
    ).rejects.toBeInstanceOf(BibleDataUnavailableError);
  });

  it("rejects data without verified attribution fields", async () => {
    await expect(
      loadBible(
        vi.fn().mockResolvedValue(
          new Response(JSON.stringify({ schemaVersion: 1, books: [] }), {
            status: 200,
            headers: { "content-type": "application/json" }
          })
        )
      )
    ).rejects.toBeInstanceOf(InvalidBibleDataError);
  });

  it("loads both bundled translations", async () => {
    const dataset = {
      schemaVersion: 1,
      translation: {
        name: "Fixture",
        sourceUrl: "https://example.test/source",
        license: "Fixture license",
        attribution: "Fixture attribution"
      },
      books: []
    };
    const fetcher = vi.fn(() =>
      Promise.resolve(
        new Response(JSON.stringify(dataset), {
        status: 200,
        headers: { "content-type": "application/json" }
        })
      )
    );

    await loadBibles(fetcher);

    expect(fetcher).toHaveBeenNthCalledWith(1, "/data/bible.json");
    expect(fetcher).toHaveBeenNthCalledWith(2, "/data/bible-erv.json");
  });
});
