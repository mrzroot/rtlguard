<p align="center"><a href="https://mrzroot.github.io/rtlguard/"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/mrz-banner-dark.svg"><img src=".github/assets/mrz-banner-light.svg" alt="RTLGUARD (گارد راست‌به‌چپ) — موتور خودکار کیفیت وب فارسی" width="100%"></picture></a></p>

<p align="center">
  <a href="LICENSE"><img alt="مجوز Apache-2.0" src="https://img.shields.io/github/license/mrzroot/rtlguard?style=flat-square"></a>
  <img alt="TypeScript و Playwright" src="https://img.shields.io/badge/Playwright-PostCSS%20%2B%20axe--core-0284c7?style=flat-square">
  <img alt="گزارش HTML و SARIF" src="https://img.shields.io/badge/reports-HTML%20%7C%20JSON%20%7C%20SARIF-059669?style=flat-square">
  <a href="https://github.com/mrzroot/rtlguard/commits"><img alt="آخرین کمیت" src="https://img.shields.io/github/last-commit/mrzroot/rtlguard?style=flat-square"></a>
</p>

<p align="center"><a href="https://mrzroot.github.io/rtlguard/?lang=fa">سایت و آزمایشگاه بازبینی</a> · <a href="README.md">English README</a> · <a href="CHANGELOG.md">تغییرات</a> · <a href="CONTRIBUTING.md">مشارکت</a></p>

# RTLGUARD (گارد راست‌به‌چپ) — رابط راست‌به‌چپ شما؛ آزمایش‌شده پیش از هر انتشار

**RTLGUARD** یک چارچوب تست خودکار مرورگر (بر پایهٔ TypeScript و Playwright) است که صفحات واقعی وب را در Chromium باز کرده و ایرادات رابط فارسی و راست‌به‌چپ را پیش از انتشار کشف می‌کند.

## قابلیت‌های کلیدی
- بررسی `dir` و `lang`، متن فارسی داخل باکس `LTR`، و جداسازی متن‌های ترکیبی فارسی و انگلیسی (`Bidi`).
- تحلیل فایل‌های CSS با **PostCSS** و پیشنهاد تبدیل خواص فیزیکی (`margin-left`) به منطقی (`margin-inline-start`).
- کشف سرریز افقی، بریدگی متن، همپوشانی عناصر و مشکلات چیدمان موبایل.
- راستی‌آزمایی لود فونت (`document.fonts`)، کشف کاراکترهای عربی `ي`/`ك` و نبود نیم‌فاصله (`ZWNJ`).
- مقایسهٔ پیکسلی اسکرین‌شات‌ها با `pixelmatch` و گزارش‌های HTML، JSON و SARIF 2.1.0.

## شروع سریع
```bash
rtlguard init
rtlguard scan --url http://localhost:3000 --locales fa,en --viewports mobile,desktop
rtlguard baseline update
rtlguard compare
rtlguard report --format html
```
