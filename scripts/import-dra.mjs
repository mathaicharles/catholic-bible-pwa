import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import usfm from "usfm-js";

const sourceDirectory = process.argv[2];
if (!sourceDirectory) {
  throw new Error(
    "Pass the extracted eBible engDRA USFM directory as the first argument."
  );
}

const categories = {
  "Old Testament": {
    Pentateuch: ["GEN", "EXO", "LEV", "NUM", "DEU"],
    History: [
      "JOS",
      "JDG",
      "RUT",
      "1SA",
      "2SA",
      "1KI",
      "2KI",
      "1CH",
      "2CH",
      "EZR",
      "NEH",
      "EST",
      "TOB",
      "JDT",
      "1MA",
      "2MA"
    ],
    Wisdom: ["JOB", "PSA", "PRO", "ECC", "SNG", "WIS", "SIR"],
    Prophets: [
      "ISA",
      "JER",
      "LAM",
      "BAR",
      "EZK",
      "DAN",
      "HOS",
      "JOL",
      "AMO",
      "OBA",
      "JON",
      "MIC",
      "NAM",
      "HAB",
      "ZEP",
      "HAG",
      "ZEC",
      "MAL"
    ]
  },
  "New Testament": {
    Gospels: ["MAT", "MRK", "LUK", "JHN"],
    Acts: ["ACT"],
    Letters: [
      "ROM",
      "1CO",
      "2CO",
      "GAL",
      "EPH",
      "PHP",
      "COL",
      "1TH",
      "2TH",
      "1TI",
      "2TI",
      "TIT",
      "PHM",
      "HEB",
      "JAS",
      "1PE",
      "2PE",
      "1JN",
      "2JN",
      "3JN",
      "JUD"
    ],
    Revelation: ["REV"]
  }
};

const catalog = new Map();
for (const [testament, groups] of Object.entries(categories)) {
  for (const [category, bookIds] of Object.entries(groups)) {
    for (const bookId of bookIds) {
      if (catalog.has(bookId)) {
        throw new Error(`Book ${bookId} appears in multiple categories.`);
      }
      catalog.set(bookId, { testament, category });
    }
  }
}

const files = fs
  .readdirSync(sourceDirectory)
  .filter((name) => name.endsWith(".usfm"))
  .sort();
if (files.length !== 73) {
  throw new Error(`Expected 73 source books; found ${files.length}.`);
}

const books = [];
const seenIds = new Set();
for (const fileName of files) {
  const source = fs.readFileSync(path.join(sourceDirectory, fileName), "utf8");
  const id = source.match(/^\\id\s+([A-Z0-9]+)/m)?.[1];
  const name = source.match(/^\\toc2\s+([^\r\n]+)/m)?.[1]?.trim();
  const group = id ? catalog.get(id) : undefined;
  if (!id || !name || !group || seenIds.has(id)) {
    throw new Error(`Missing or unexpected catalog metadata in ${fileName}.`);
  }

  const parsed = usfm.toJSON(source);
  const chapters = Object.entries(parsed.chapters)
    .filter(([number]) => /^[1-9]\d*$/.test(number))
    .sort(([left], [right]) => Number(left) - Number(right))
    .map(([number, verseData]) => ({
      number: Number(number),
      verses: Object.entries(verseData)
        .filter(([verseNumber]) => /^[1-9]\d*$/.test(verseNumber))
        .sort(
          ([left], [right]) => Number(left) - Number(right)
        )
        .map(([verseNumber, data]) => {
          const text = plainText(data.verseObjects);
          if (!text) {
            throw new Error(
              `Empty verse text in ${id}, chapter ${number}, verse ${verseNumber}.`
            );
          }
          return { number: Number(verseNumber), text };
        })
    }));

  if (chapters.length === 0 || chapters.some((chapter) => chapter.verses.length === 0)) {
    throw new Error(`Incomplete chapter data in ${id}.`);
  }

  seenIds.add(id);
  books.push({
    id,
    name,
    testament: group.testament,
    category: group.category,
    chapters
  });
}

const missingIds = [...catalog.keys()].filter((id) => !seenIds.has(id));
if (missingIds.length > 0) {
  throw new Error(`Source is missing expected books: ${missingIds.join(", ")}.`);
}

const dataset = {
  schemaVersion: 1,
  translation: {
    name: "Douay-Rheims 1899",
    sourceUrl: "https://ebible.org/details.php?id=engDRA",
    license: "Public Domain (as stated by eBible.org)",
    attribution:
      "Douay-Rheims American Edition of 1899, translated by the English College, Douai. Text and USFM source provided by eBible.org."
  },
  books
};

const outputPath = path.resolve("public/data/bible.json");
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(dataset)}\n`, "utf8");
console.log(
  `Imported ${books.length} books, ${books.reduce((total, book) => total + book.chapters.length, 0)} chapters.`
);

function plainText(verseObjects) {
  return verseObjects
    .map((object) => {
      if (object.type === "word" || object.type === "text") {
        return object.text ?? "";
      }
      if (Array.isArray(object.children)) return plainText(object.children);
      return "";
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim()
    .normalize("NFC");
}
