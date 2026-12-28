import { describe, expect, it, vi } from "vitest";
import {
  BibleDataUnavailableError,
  InvalidBibleDataError,
  loadBible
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
});
