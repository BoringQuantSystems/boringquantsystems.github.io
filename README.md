![boringquantsystems.github.io banner](https://raw.githubusercontent.com/BoringQuantSystems/boringquantsystems.github.io/main/assets/readme-banner-v3.jpg)

[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

`boringquantsystems.github.io` is the BoringQuantSystems website: exact, reproducible engines for markets. A machine-made house.

The page is plain HTML and JavaScript in `docs/`, with no build step and no library. It opens on a live
order book that runs in the browser.

| File                         | What it holds                             |
| ---------------------------- | ----------------------------------------- |
| `docs/index.html`            | text and styles                           |
| `docs/site.js`               | the project cards: names, lines and links |
| `docs/book.js`               | the order book and the random order flow  |
| `docs/hero.js`               | how the opening draws the book            |
| `docs/models.js`             | the 3D object on each card                |
| `docs/gl.js`, `docs/page.js` | the renderer and the page logic           |

## Check it

```
mise run check
python3 -m http.server -d docs
```

The check runs `tests/book.js` and reads every script for syntax errors. The test sends 200,000
random events to the order book and compares every trade with a slow, separate version of the rules.

## Pages

Source: `main`, folder `/docs`.

## Licence

Apache-2.0. See [LICENSE](LICENSE). The fonts in `docs/fonts/` stay under the SIL Open Font License 1.1. See `docs/fonts/mm-heddle-OFL.txt` and `docs/fonts/mm-sans-OFL.txt`.
