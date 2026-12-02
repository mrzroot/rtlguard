# RTLGUARD Architecture

- `src/browser/runner.ts`: Launches Chromium via Playwright across route × locale × theme × viewport matrices, waits for `document.fonts.ready`, captures full-page PNGs, and invokes all inspection engines.
- `src/analyzers/rtl.ts`: Inspects DOM `dir`/`lang`, Persian-in-LTR containers, unisolated mixed-script bidi text, and PostCSS AST physical CSS properties.
- `src/analyzers/layout.ts`: Measures horizontal overflow, clipped `scrollWidth`/`scrollHeight` containers, off-screen elements, and sibling overlaps.
- `src/analyzers/typography.ts`: Checks `document.fonts` load status, Arabic `ي`/`ك` leakage, missing ZWNJ half-spaces, and numeral consistency.
- `src/analyzers/a11y.ts`: Executes `axe-core` localization/accessibility rules inside the page.
- `src/visual/diff.ts`: Compares PNG baselines using `pixelmatch` and generates diff overlays.
- `src/reporters/`: Outputs HTML, JSON, and SARIF 2.1.0 reports; `src/storage/history.ts` records scan history in SQLite (`node:sqlite`).
