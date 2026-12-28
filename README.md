# Catholic Bible

An installable, offline-first Catholic Bible reader built with React, TypeScript, and Vite.

## Features

- Browse the Douay-Rheims American Edition or English Revised Version by testament, category, book, and chapter.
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
| `npm run mobile:assets` | Generate native app icons and splash screens from `assets/`. |
| `npm run mobile:sync:android` | Build the web app and sync the Android project. |
| `npm run mobile:sync:ios` | Build the web app and sync the iOS project (macOS). |
| `npm run mobile:android` | Sync and open the Android project in Android Studio. |
| `npm run mobile:ios` | Sync and open the iOS project in Xcode (macOS). |
| `npm run data:import:dra -- <path-to-usfm-directory>` | Rebuild the bundled Bible data from an extracted Douay-Rheims USFM source directory. |

## Native mobile builds

Capacitor packages the React app for iOS and Android. The native projects are in `ios/` and `android/`. Install Android Studio with its SDK to run Android builds; iOS builds and signing require macOS with Xcode.

After changing web code, run the matching platform sync command, then open the platform project with Android Studio or Xcode. The current app identifier is `com.mathaicharles.catholicbible`; choose the final identifier before publishing to app stores.

The branded icon and splash source images are in `assets/`. Regenerate the Android and iOS native image resources with `npm run mobile:assets`.

## Scripture text

The default bundled text is the Douay-Rheims American Edition of 1899. The text and USFM source were provided by [eBible.org](https://ebible.org/details.php?id=engDRA), which identifies the text as public domain and the translation as the work of the English College, Douai.

The English Revised Version (ERV) is also bundled as a selectable 66-book edition. It does not include the Catholic deuterocanonical books. Its source is the [OpenBible.com PDF](https://openbible.com/pdfs/erv.pdf); OpenBible.com states that hosted downloads are public domain / CC0. Source details are included in `public/data/bible-source.txt` and `public/data/bible-erv-source.txt`.

## Privacy

The app does not require an account. Bookmarks, highlights, and notes are stored in the browser on the device where they were created. Daily reading references are retrieved from an external feed and link to the USCCB for the full readings.
