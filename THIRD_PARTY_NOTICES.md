# Third-party notices

The MIT license in `LICENSE` applies to the project's original code and artwork. It does not replace or change the terms for third-party software, Bible texts, or external reading-reference data listed here.

## Bible texts

- **Douay-Rheims American Edition (1899):** The translation is the work of the English College, Douai. The text and USFM source were provided by [eBible.org](https://ebible.org/details.php?id=engDRA), which identifies the text as public domain. Source and attribution details: [`public/data/bible-source.txt`](public/data/bible-source.txt).
- **English Revised Version (ERV):** Text sourced from [OpenBible.com](https://openbible.com/erv/) and its [ERV PDF](https://openbible.com/pdfs/erv.pdf). OpenBible.com states that its hosted downloads are dedicated to the public domain / CC0; see [its terms](https://berean.bible/terms.htm). The bundled edition contains 66 books and does not include the Catholic deuterocanonical books. Source details: [`public/data/bible-erv-source.txt`](public/data/bible-erv-source.txt).

## Reading references

- **Catholic Readings API:** The app retrieves daily reading references from [cpbjr/catholic-readings-api](https://github.com/cpbjr/catholic-readings-api), licensed under [MIT](https://github.com/cpbjr/catholic-readings-api/blob/main/LICENSE). The app links to the [USCCB](https://www.usccb.org/) for the full readings and does not bundle those readings from the USCCB.

## Direct software dependencies

The project uses these direct packages. Package versions are recorded in [`package-lock.json`](package-lock.json); each package's own license applies.

| Packages | License | Upstream project |
| --- | --- | --- |
| `@capacitor/android`, `@capacitor/core`, `@capacitor/ios`, `@capacitor/cli` | MIT | [Capacitor](https://github.com/ionic-team/capacitor) |
| `@capacitor/assets` | MIT | [Capacitor Assets](https://github.com/ionic-team/capacitor-assets) |
| `react`, `react-dom` | MIT | [React](https://github.com/facebook/react) |
| `@vitejs/plugin-react`, `vite` | MIT | [Vite](https://github.com/vitejs/vite) |
| `vite-plugin-pwa` | MIT | [Vite PWA](https://github.com/vite-pwa/vite-plugin-pwa) |
| `@testing-library/jest-dom`, `@testing-library/react`, `@testing-library/user-event` | MIT | [Testing Library](https://github.com/testing-library) |
| `@types/react`, `@types/react-dom` | MIT | [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped) |
| `jsdom` | MIT | [jsdom](https://github.com/jsdom/jsdom) |
| `typescript` | Apache-2.0 | [Microsoft TypeScript](https://github.com/microsoft/TypeScript) |
| `usfm-js` | ISC | [usfm-js on npm](https://www.npmjs.com/package/usfm-js) |
| `vitest` | MIT | [Vitest](https://github.com/vitest-dev/vitest) |

This table lists direct dependencies only. Transitive npm dependencies are recorded in `package-lock.json` and retain their respective licenses.
