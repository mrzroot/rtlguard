<p align="center"><a href="https://mrzroot.github.io/rtlguard/"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/mrz-banner-dark.svg"><img src=".github/assets/mrz-banner-light.svg" alt="RTLGUARD — Automated Persian &amp; RTL Web Quality Engine" width="100%"></picture></a></p>

<p align="center">
  <a href="LICENSE"><img alt="License Apache-2.0" src="https://img.shields.io/github/license/mrzroot/rtlguard?style=flat-square"></a>
  <img alt="TypeScript &amp; Playwright" src="https://img.shields.io/badge/Playwright-PostCSS%20%2B%20axe--core-0284c7?style=flat-square">
  <img alt="Outputs HTML · JSON · SARIF" src="https://img.shields.io/badge/reports-HTML%20%7C%20JSON%20%7C%20SARIF-059669?style=flat-square">
  <a href="https://github.com/mrzroot/rtlguard/commits"><img alt="Last commit" src="https://img.shields.io/github/last-commit/mrzroot/rtlguard?style=flat-square"></a>
</p>

<p align="center"><a href="https://mrzroot.github.io/rtlguard/?lang=en">Website &amp; Inspector</a> · <a href="https://mrzroot.github.io/rtlguard/?lang=fa">سایت فارسی</a> · <a href="README.fa.md">فارسی</a> · <a href="CHANGELOG.md">Changelog</a> · <a href="CONTRIBUTING.md">Contributing</a></p>

# RTLGUARD — Your RTL Interface. Tested Before Every Release.

RTLGUARD is an automated browser-testing framework built with TypeScript, Playwright, PostCSS, `pixelmatch`, and `axe-core` that opens real web pages in Chromium to detect Persian & RTL visual, layout, bidi, and typography defects.

## Five Specialized Inspection Engines
1. **RTL & PostCSS Engine**: Validates `<html lang="fa" dir="rtl">`, detects Persian text inside `direction: ltr` containers, flags unisolated mixed Persian/Latin bidi tokens, and analyzes stylesheets with PostCSS to warn on physical properties (`margin-left`, `padding-right`, `text-align: left`).
2. **Visual Layout Engine**: Measures real horizontal overflow, clipped `scrollWidth`/`scrollHeight` containers, overlapping elements, and off-screen mobile elements.
3. **Persian Typography Engine**: Verifies `document.fonts` load status, Arabic `ي`/`ك` leakage, missing ZWNJ half-spaces (`می‌شود`), and mixed Persian/ASCII numeral consistency.
4. **Visual Regression Engine**: Captures per-route/locale/theme/viewport PNG baselines and compares them with `pixelmatch`.
5. **Accessibility Engine**: Runs `axe-core` localization and semantic checks in-page.

## CLI Commands
```bash
rtlguard init
rtlguard scan --url http://localhost:3000 --locales fa,en --viewports mobile,desktop
rtlguard scan --config rtlguard.config.ts
rtlguard baseline update
rtlguard compare
rtlguard report --format html
```

## Playwright Integration
```ts
import { assertRtlGuard } from "rtlguard/playwright";

await page.goto("http://localhost:3000");
await assertRtlGuard(page, { locale: "fa", viewport: "mobile" });
```

## License
Apache-2.0 — see [LICENSE](./LICENSE), [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md), [docs/INSTALL.md](./docs/INSTALL.md), and [docs/USER_GUIDE.md](./docs/USER_GUIDE.md).
