# Catholic Bible

An installable, offline-first Catholic Bible reader built with React, TypeScript, and Vite.

## Features

- Browse the Douay-Rheims American Edition by testament, category, book, and chapter.
- Search Scripture by words or references.
- Bookmark and highlight verses, and add personal notes. These annotations stay in the browser's local storage.
- View United States Catholic Mass reading references by date, with links to the full readings on the USCCB website.
- Install the app as a progressive web app. Scripture is bundled with the app; daily reading references are fetched online and cached for offline use.

## Getting started

Requires Node.js and npm.

```sh
npm install
npm run dev
```

Vite prints the local development URL in the terminal.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm test` | Run the test suite. |
| `npm run build` | Type-check and create the production build in `dist/`. |
| `npm run data:import:dra -- <path-to-usfm-directory>` | Rebuild the bundled Bible data from an extracted Douay-Rheims USFM source directory. |

## Scripture text

The bundled text is the Douay-Rheims American Edition of 1899. The text and USFM source were provided by [eBible.org](https://ebible.org/details.php?id=engDRA), which identifies the text as public domain and the translation as the work of the English College, Douai. Source details are included in `public/data/bible-source.txt`.

## Privacy

The app does not require an account. Bookmarks, highlights, and notes are stored in the browser on the device where they were created. Daily reading references are retrieved from an external feed and link to the USCCB for the full readings.
